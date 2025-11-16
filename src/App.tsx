
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { 
  REGIONS, 
  API_CONFIG, 
  UI_CONFIG, 
  PDF_CONFIG, 
  ERROR_MESSAGES, 
  LOADING_MESSAGES 
} from '@config';
import { Finding, EnrichedFindingData, RuleDetails } from '@types';
import { ExclamationIcon, SpinnerIcon, DownloadIcon } from '@components/icons';
import ReportDisplay from '@components/ReportDisplay';
import FindingsTable from '@components/FindingsTable';
import FindingsTableVirtualized from '@components/FindingsTableVirtualized';
import ErrorDisplay from '@components/ErrorDisplay';
import { UserProfileCompact } from '@components';
import UserSidebar from '@components/UserSidebar';
import { getCachedEnrichments, saveEnrichment } from '@services/cache';
import { 
  AppError, 
  BackendError, 
  NetworkError, 
  AIError,
  ValidationError,
  NotFoundError,
  createErrorFromResponse,
  logError 
} from '@types/errors';
import { addRumAction, addRumContext } from '@services/datadog-rum';

// JSPDF is loaded from CDN, so we declare its type for TypeScript
declare const jspdf: any;

// Backend API URL - uses relative URL in production (nginx proxy), localhost in dev
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 
  (import.meta.env.DEV ? 'http://localhost:3002' : '');

export default function App() {
  const [region, setRegion] = useState('us1');
  // API keys are now optional - backend can use defaults
  const [apiKey, setApiKey] = useState('');
  const [appKey, setAppKey] = useState('');
  const [useCustomKeys, setUseCustomKeys] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [isEnriching, setIsEnriching] = useState(false);
  const [enrichedReport, setEnrichedReport] = useState<string>('');
  const [error, setError] = useState<Error | AppError | null>(null);

  // New state for preview flow
  const [previewFindings, setPreviewFindings] = useState<Finding[]>([]);
  const [totalFindingsCount, setTotalFindingsCount] = useState(0);
  const [reportStage, setReportStage] = useState<'initial' | 'preview' | 'complete'>('initial');

  // Progress tracking for AI enrichment
  const [enrichmentProgress, setEnrichmentProgress] = useState({ current: 0, total: 0 });
  
  // PDF generation state
  const [isPdfGenerating, setIsPdfGenerating] = useState(false);
  
  // User info from IAP
  const [user, setUser] = useState<{ id?: string; name?: string; email?: string } | null>(null);
  
  // Sidebar state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Computed state for processing status
  const isProcessing = useMemo(() => loading || isEnriching || isPdfGenerating, [loading, isEnriching, isPdfGenerating]);

  // Fetch user information on mount
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await fetch(`${BACKEND_URL}/api/user`);
        if (response.ok) {
          const data = await response.json();
          if (data.authenticated && data.user) {
            setUser(data.user);
            addRumContext('user_authenticated_via_iap', true);
          }
        }
      } catch (error) {
        console.warn('Failed to fetch user info:', error);
      }
    };
    fetchUser();
  }, []);


  const generateEnrichedReport = async (enrichedFindings: EnrichedFindingData[]) => {
    if (enrichedFindings.length === 0) return;

    const startTime = Date.now();
    setIsEnriching(true);
    setError(null);
    
    // Track action start
    addRumAction('report_generation_started', {
      findingsCount: enrichedFindings.length
    });
    
    try {
      // Group findings by rule ID for caching
      const findingsByRuleId = new Map<string, EnrichedFindingData[]>();
      enrichedFindings.forEach(finding => {
        const ruleId = finding.finding.attributes.rule.id;
        if (!findingsByRuleId.has(ruleId)) {
          findingsByRuleId.set(ruleId, []);
        }
        findingsByRuleId.get(ruleId)!.push(finding);
      });

      const uniqueRuleIds = Array.from(findingsByRuleId.keys());
      setEnrichmentProgress({ current: 0, total: uniqueRuleIds.length });
      
      // Check cache for all rule IDs
      const cachedEnrichments = getCachedEnrichments(uniqueRuleIds);
      const uncachedRuleIds = uniqueRuleIds.filter(id => !cachedEnrichments.has(id));
      
      console.log(`Cache stats: ${cachedEnrichments.size} cached, ${uncachedRuleIds.length} need AI generation`);
      
      // Process uncached rules with backend AI API (batch)
      const newlyEnrichedContent = new Map<string, string>();
      
      if (uncachedRuleIds.length > 0) {
        setEnrichmentProgress({ 
          current: cachedEnrichments.size, 
          total: uniqueRuleIds.length 
        });
        
        // Prepare batch request for backend
        const rules = uncachedRuleIds.map(ruleId => {
          const ruleFinding = findingsByRuleId.get(ruleId)![0];
          return {
            ruleId,
            ruleName: ruleFinding.finding.attributes.rule.name,
            findingsCount: findingsByRuleId.get(ruleId)!.length
          };
        });
        
        // Call backend API for AI enrichment (batch)
        const response = await fetch(`${BACKEND_URL}/api/generate-enrichments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ rules })
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
          throw new AIError(
            errorData.message || 'Failed to generate AI enrichments',
            errorData.details
          );
        }
        
        const data = await response.json();
        
        // Process successful enrichments
        data.enrichments.forEach((enrichment: any) => {
          newlyEnrichedContent.set(enrichment.ruleId, enrichment.enrichedContent);
          saveEnrichment(enrichment.ruleId, enrichment.enrichedContent, enrichment.ruleName);
        });
        
        // Log any errors from backend
        if (data.errors && data.errors.length > 0) {
          console.warn('Some enrichments failed:', data.errors);
        }
      }
      
      setEnrichmentProgress({ current: uniqueRuleIds.length, total: uniqueRuleIds.length });
      
      // Combine cached and new content to build the full report
      const reportSections: string[] = [];
      
      // Add report header
      reportSections.push(`# Cloud Security Posture Management Report - ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`);
      reportSections.push('');
      
      // Add executive summary
      reportSections.push('## Executive Summary');
      reportSections.push('');
      reportSections.push(`This report contains **${enrichedFindings.length} security findings** across **${uniqueRuleIds.length} unique security rules** in your cloud infrastructure.`);
      reportSections.push('');
      reportSections.push('### Key Highlights:');
      reportSections.push(`- Total Findings: **${enrichedFindings.length}**`);
      reportSections.push(`- Unique Security Rules: **${uniqueRuleIds.length}**`);
      reportSections.push(`- Cached Results Used: **${cachedEnrichments.size}** (faster processing)`);
      reportSections.push(`- AI Enrichments: **${newlyEnrichedContent.size}** generated`);
      reportSections.push('');
      reportSections.push('---');
      reportSections.push('');
      
      // Add each rule's enriched content
      for (const ruleId of uniqueRuleIds) {
        const ruleFinding = findingsByRuleId.get(ruleId)![0];
        const ruleName = ruleFinding.finding.attributes.rule.name;
        
        // Try to use AI-generated content first, then fallback to remediation content
        if (cachedEnrichments.has(ruleId)) {
          // Use cached AI-generated content
          reportSections.push(cachedEnrichments.get(ruleId)!.enriched_content);
        } else if (newlyEnrichedContent.has(ruleId)) {
          // Use newly AI-generated content
          reportSections.push(newlyEnrichedContent.get(ruleId)!);
        } else {
          // Fallback: Use the remediation content from finding details
          reportSections.push(`## ${ruleName}`);
          reportSections.push('');
          reportSections.push(ruleFinding.details.options?.remediation?.markdown || 'No details available.');
        }
        reportSections.push('');
        reportSections.push('---');
        reportSections.push('');
      }
      
      // Add next steps
      reportSections.push('## Next Steps');
      reportSections.push('');
      reportSections.push('1. **Immediate Action**: Review and remediate high-severity findings within 7 days');
      reportSections.push('2. **Regular Review**: Address medium-severity findings within 30 days');
      reportSections.push('3. **Follow-up**: Schedule a review meeting to track progress');
      reportSections.push('');
      reportSections.push('For questions or assistance, contact your Security Team.');
      reportSections.push('');
      reportSections.push('*This report is generated monthly. Next report: ' + new Date(Date.now() + 30*24*60*60*1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) + '*');
      
      const finalReport = reportSections.join('\n');
      setEnrichedReport(finalReport);
      setReportStage('complete');
      
      // Track successful completion
      const cacheHitRate = cachedEnrichments.size / uniqueRuleIds.length * 100;
      addRumAction('report_generation_completed', {
        findingsCount: enrichedFindings.length,
        rulesProcessed: uniqueRuleIds.length,
        cacheHitRate: Math.round(cacheHitRate),
        aiCallsNeeded: uncachedRuleIds.length,
        duration: Date.now() - startTime
      });
      
      // Track AI enrichment usage specifically
      if (uncachedRuleIds.length > 0) {
        addRumAction('ai_enrichment_used', {
          model: 'gemini-pro',
          rulesEnriched: uncachedRuleIds.length,
          cacheHitRate: Math.round(cacheHitRate),
          totalDuration: Date.now() - startTime
        });
      }

    } catch (e: any) {
      const aiError = e instanceof AppError ? e : new AIError(e.message || 'Failed to generate AI report');
      logError(aiError, { operation: 'generateEnrichedReport', findingsCount: enrichedFindings.length });
      setError(aiError);
      setEnrichedReport('');
      setReportStage('preview'); // Revert to preview on error
      
      // Track failure
      addRumAction('report_generation_failed', {
        findingsCount: enrichedFindings.length,
        duration: Date.now() - startTime,
        errorType: aiError.constructor.name,
        errorMessage: aiError.message
      });
    } finally {
      setIsEnriching(false);
    }
  };

  const handleFetchPreview = useCallback(async () => {
    const startTime = Date.now();
    
    // Track action start
    addRumAction('fetch_findings_started', {
      region,
      useCustomKeys
    });
    
    // API keys are now optional - backend can use defaults
    // Only validate if user explicitly wants to use custom keys
    if (useCustomKeys && (!apiKey || !appKey)) {
      setError(new ValidationError(ERROR_MESSAGES.MISSING_KEYS));
      addRumAction('fetch_findings_failed', {
        region,
        reason: 'missing_keys',
        duration: Date.now() - startTime
      });
      return;
    }

    setLoading(true);
    setLoadingMessage(LOADING_MESSAGES.FETCHING_FINDINGS);
    setError(null);
    setPreviewFindings([]);
    setEnrichedReport('');
    setReportStage('initial');

    try {
      // First, get count from backend
      setLoadingMessage(LOADING_MESSAGES.CONNECTING);
      
      const countResponse = await fetch(`${BACKEND_URL}/api/findings/count`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          region,
          ...(useCustomKeys && { apiKey, appKey })
        })
      });
      
      if (!countResponse.ok) {
        const errorData = await countResponse.json().catch(() => ({ error: 'Unknown error' }));
        if (countResponse.status === 401 || countResponse.status === 403) {
            throw new Error('Authentication error: Invalid API or APP key. Please verify your credentials and permissions.');
        }
        throw new Error(errorData.error || errorData.message || `Backend error: ${countResponse.status}`);
      }

      const countData = await countResponse.json();
      const totalCount = countData.totalCount || 0;
      
      if (totalCount === 0) {
        setError(new NotFoundError('findings'));
        setLoading(false);
        setLoadingMessage('');
        return;
      }

      // Fetch all findings (capped at max limit for reasonable performance)
      const limit = Math.min(totalCount, API_CONFIG.MAX_FINDINGS_LIMIT);
      setLoadingMessage(`${LOADING_MESSAGES.FETCHING_FINDINGS} (${limit.toLocaleString()})...`);
      
      const findingsResponse = await fetch(`${BACKEND_URL}/api/findings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          region,
          limit,
          ...(useCustomKeys && { apiKey, appKey })
        })
      });
      
      if (!findingsResponse.ok) {
        const errorData = await findingsResponse.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || 'Failed to fetch findings.');
      }

      const findingsData = await findingsResponse.json();
      const fetchedFindings: Finding[] = findingsData.data || [];
      
      if (fetchedFindings.length > 0) {
        setPreviewFindings(fetchedFindings);
        setTotalFindingsCount(totalCount);
        setReportStage('preview');
        
        // Track successful completion
        addRumAction('fetch_findings_completed', {
          region,
          findingsCount: fetchedFindings.length,
          totalCount,
          duration: Date.now() - startTime,
          useCustomKeys
        });
      } else {
        setError(new NotFoundError('findings'));
        addRumAction('fetch_findings_failed', {
          region,
          reason: 'no_findings',
          duration: Date.now() - startTime
        });
      }

    } catch (e: any) {
      const backendError = e instanceof AppError ? e : new BackendError(e.message || ERROR_MESSAGES.BACKEND_ERROR);
      logError(backendError, { operation: 'handleFetchPreview', region, useCustomKeys });
      setError(backendError);
      
      // Track failure
      addRumAction('fetch_findings_failed', {
        region,
        reason: backendError.constructor.name,
        errorMessage: backendError.message,
        duration: Date.now() - startTime,
        useCustomKeys
      });
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  }, [apiKey, appKey, region, useCustomKeys]); // Dependencies for useCallback

  const handleGenerateFullReport = useCallback(async () => {
    // API keys are now optional - backend can use defaults
    if (useCustomKeys && (!apiKey || !appKey)) {
      setError(new ValidationError(ERROR_MESSAGES.MISSING_KEYS));
      return;
    }

    setLoading(true);
    setLoadingMessage(LOADING_MESSAGES.FETCHING_FINDINGS);
    setError(null);
    setEnrichedReport('');
    // Keep reportStage as 'preview' to avoid showing duplicate buttons

    try {
      // Step 1: Fetch all findings (capped at max limit for performance)
      const limit = Math.min(totalFindingsCount, API_CONFIG.MAX_FINDINGS_LIMIT);
      
      const findingsResponse = await fetch(`${BACKEND_URL}/api/findings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          region,
          limit,
          ...(useCustomKeys && { apiKey, appKey })
        })
      });
      
      if (!findingsResponse.ok) {
        const errorData = await findingsResponse.json().catch(() => ({ error: 'Unknown error' }));
        if (findingsResponse.status === 401 || findingsResponse.status === 403) {
            throw new Error('Authentication error: Invalid API or APP key. Please verify your credentials and permissions.');
        }
        throw new Error(errorData.error || errorData.message || 'Failed to fetch full list of findings.');
      }

      const findingsData = await findingsResponse.json();
      const fetchedFindings: Finding[] = findingsData.data || [];
      
      if (fetchedFindings.length > 0) {
        // Step 2: OPTION 1 FIX - Generate report directly from findings data
        // The Rules API doesn't exist, so we work with available data
        setLoadingMessage(LOADING_MESSAGES.PREPARING_REPORT);
        
        // Helper function to extract compliance frameworks from tags
        const extractComplianceFrameworks = (tags: string[]): string[] => {
          const frameworks = new Set<string>();
          tags.forEach(tag => {
            if (tag.startsWith('framework:')) {
              const framework = tag.replace('framework:', '').toUpperCase();
              frameworks.add(framework);
            }
          });
          return Array.from(frameworks).sort();
        };
        
        // Group findings by rule for better reporting
        const findingsByRule = new Map<string, Finding[]>();
        fetchedFindings.forEach(finding => {
          const ruleId = finding.attributes.rule.id;
          if (!findingsByRule.has(ruleId)) {
            findingsByRule.set(ruleId, []);
          }
          findingsByRule.get(ruleId)!.push(finding);
        });
        
        // Prepare enriched data using only findings information
        const enrichedFindingsData: EnrichedFindingData[] = Array.from(findingsByRule.entries()).map(([ruleId, findings]) => {
          const firstFinding = findings[0];
          const frameworks = extractComplianceFrameworks(firstFinding.attributes.tags);
          
          // Create mock rule details using available data
                    const details: RuleDetails = {
            name: firstFinding.attributes.rule.name,
            description: `This security finding affects ${findings.length} resource(s) in your environment.`,
            message: `Severity: ${firstFinding.attributes.status.toUpperCase()}. Compliance frameworks: ${frameworks.join(', ') || 'None specified'}.`,
            options: {
                            remediation: {
                markdown: `## Remediation Steps

For detailed remediation guidance specific to this rule, please visit the Datadog Security UI:

**[View Findings for this Rule in Datadog →](https://app.datadoghq.com/security/compliance?query=-dd_rule_type%3A%2A%20-vulnerability_type%3A%28application_code_vulnerability%20OR%20application_library_vulnerability%20OR%20container_image_vulnerability%20OR%20iac_misconfiguration%29%20%40workflow.rule.id%3A${ruleId}&security__aggregation=workflow.rule.name&security__live=true&security__nested-sort=%40evaluation_changed_at-desc&security__sort=severity-desc&sort=severity-desc)**

_Query filter: \`@workflow.rule.id:${ruleId}\`_

### Affected Resources (${findings.length} total${findings.length > 10 ? ', showing first 10' : ''}):

${findings.slice(0, 10).map((f, idx) => 
  `${idx + 1}. **${f.attributes.resource}** (${f.attributes.resource_type})`
).join('\n')}
${findings.length > 10 ? `\n... and ${findings.length - 10} more resources` : ''}

### Compliance Impact:
${frameworks.length > 0 ? frameworks.map(fw => `- ${fw}`).join('\n') : 'No specific compliance frameworks tagged'}

### Next Steps:
1. Click the link above to view detailed remediation steps in Datadog
2. Review and prioritize affected resources based on criticality
3. Coordinate with resource owners to implement fixes
4. Re-scan to verify remediation
`
              }
            }
          };
          
          return {
            finding: firstFinding,
            details: details
          };
        });

        setLoading(false);
        setLoadingMessage('');
        await generateEnrichedReport(enrichedFindingsData);
      } else {
        setError(new NotFoundError('findings'));
        setReportStage('initial'); // Go back to the start
      }

    } catch (e: any) {
      const backendError = e instanceof AppError ? e : new BackendError(e.message || ERROR_MESSAGES.BACKEND_ERROR);
      logError(backendError, { operation: 'handleGenerateFullReport', region, useCustomKeys, totalFindingsCount });
      setError(backendError);
      setEnrichedReport('');
      setReportStage('initial'); // Go back to the start on error
    } finally {
      // Ensure loading state is always reset, unless enriching has started
      if (!isEnriching) {
        setLoading(false);
        setLoadingMessage('');
      }
    }
  }, [apiKey, appKey, region, useCustomKeys, totalFindingsCount, isEnriching]); // Dependencies for useCallback

  const generatePDF = useCallback(async () => {
    if (!enrichedReport) return;
    
    const startTime = Date.now();
    setIsPdfGenerating(true);
    setLoadingMessage(LOADING_MESSAGES.GENERATING_PDF);
    
    // Track PDF download started
    addRumAction('pdf_download_started', {
      reportSize: Math.round(enrichedReport.length / 1024), // Size in KB
      findingsCount: previewFindings.length
    });
    
    // Find the rendered HTML report element
    const reportElement = document.querySelector('.markdown-content');
    if (!reportElement) {
      const pdfError = new AppError(
        'Report element not found in DOM',
        ERROR_MESSAGES.PDF_ERROR,
        true,
        500
      );
      logError(pdfError, { operation: 'generatePDF' });
      setError(pdfError);
      setIsPdfGenerating(false);
      setLoadingMessage('');
      return;
    }

    try {
      // Show loading indicator
      const originalButton = document.querySelector('[data-pdf-button]') as HTMLButtonElement;
      if (originalButton) {
        originalButton.disabled = true;
        originalButton.textContent = LOADING_MESSAGES.GENERATING_PDF;
      }

      // Create a clone of the report for PDF generation with better styling
      const clone = reportElement.cloneNode(true) as HTMLElement;
      
      // CRITICAL FIX: Remove height constraints and overflow to capture full content
      clone.style.maxHeight = 'none';
      clone.style.height = 'auto';
      clone.style.overflow = 'visible';
      clone.style.backgroundColor = 'white';
      clone.style.color = 'black';
      clone.style.padding = '40px';
      clone.style.maxWidth = '800px';
      clone.style.margin = '0 auto';
      clone.style.boxSizing = 'border-box';
      
      // Apply print-friendly styles to the clone
      const style = document.createElement('style');
      style.textContent = `
        .pdf-container {
          background-color: white !important;
        }
        .pdf-container * {
          color: black !important;
          background-color: transparent !important;
          max-height: none !important;
          overflow: visible !important;
        }
        .pdf-container h1 {
          color: #1a1a1a !important;
          border-bottom: 2px solid #333 !important;
          padding-bottom: 10px !important;
          margin-bottom: 20px !important;
        }
        .pdf-container h2 {
          color: #2a2a2a !important;
          margin-top: 20px !important;
          margin-bottom: 10px !important;
        }
        .pdf-container h3 {
          color: #3a3a3a !important;
          margin-top: 15px !important;
          margin-bottom: 8px !important;
        }
        .pdf-container p {
          margin: 8px 0 !important;
          line-height: 1.6 !important;
        }
        .pdf-container a {
          color: #0066cc !important;
          text-decoration: underline !important;
        }
        .pdf-container ul, .pdf-container ol {
          margin: 10px 0 !important;
          padding-left: 30px !important;
        }
        .pdf-container li {
          margin: 5px 0 !important;
        }
        .pdf-container code {
          background-color: #f5f5f5 !important;
          color: #d63384 !important;
          border: 1px solid #ddd !important;
          padding: 2px 6px !important;
          border-radius: 3px !important;
        }
        .pdf-container pre {
          background-color: #f8f8f8 !important;
          border: 1px solid #ddd !important;
          padding: 12px !important;
          border-radius: 4px !important;
          overflow-x: auto !important;
        }
        .pdf-container hr {
          border: none !important;
          border-top: 1px solid #ccc !important;
          margin: 20px 0 !important;
        }
      `;
      
      // Create temporary container
      const container = document.createElement('div');
      container.className = 'pdf-container';
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.top = '0';
      container.style.backgroundColor = 'white';
      container.style.width = `${PDF_CONFIG.CONTAINER_WIDTH_PX}px`;
      container.style.minHeight = '100vh';
      container.appendChild(style);
      container.appendChild(clone);
      document.body.appendChild(container);

      // Wait for DOM to settle
      await new Promise(resolve => setTimeout(resolve, UI_CONFIG.PDF_GENERATION_DELAY_MS));

      // Use jsPDF's html method which handles pagination automatically
      // This avoids the "corrupt PNG" issue with large documents
      const pdf = new jspdf.jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      await pdf.html(clone, {
        callback: function(doc) {
          // Clean up temporary container
          document.body.removeChild(container);
          
          // Save PDF
          const timestamp = new Date().toISOString().split('T')[0];
          const filename = `Datadog_CSPM_Report_${timestamp}.pdf`;
          doc.save(filename);
          
          // Track successful PDF download
          addRumAction('pdf_downloaded', {
            reportSize: Math.round(enrichedReport.length / 1024), // Size in KB
            findingsCount: previewFindings.length,
            duration: Date.now() - startTime,
            filename
          });
          
          // Reset PDF generation state
          setIsPdfGenerating(false);
          setLoadingMessage('');
        },
        x: PDF_CONFIG.PAGE_MARGIN_MM,
        y: PDF_CONFIG.PAGE_MARGIN_MM,
        width: PDF_CONFIG.PAGE_WIDTH_MM, // A4 width minus margins (210mm - 20mm)
        windowWidth: PDF_CONFIG.WINDOW_WIDTH_PX
      });

      // Restore button
      if (originalButton) {
        originalButton.disabled = false;
        originalButton.innerHTML = '<svg class="h-5 w-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>Download PDF';
      }

      console.log('PDF generated successfully!');
    } catch (error: any) {
      const pdfError = new AppError(
        `PDF generation failed: ${error.message || 'Unknown error'}`,
        ERROR_MESSAGES.PDF_ERROR,
        true,
        500
      );
      logError(pdfError, { operation: 'generatePDF', originalError: error.message });
      setError(pdfError);
      
      // Track PDF download failure
      addRumAction('pdf_download_failed', {
        reportSize: Math.round(enrichedReport.length / 1024), // Size in KB
        findingsCount: previewFindings.length,
        duration: Date.now() - startTime,
        errorType: error.constructor?.name || 'Unknown',
        errorMessage: error.message
      });
      
      // Clean up temporary container if it still exists
      const containers = document.querySelectorAll('.pdf-container');
      containers.forEach(c => {
        if (c.parentNode) {
          c.parentNode.removeChild(c);
        }
      });
      
      // Restore button on error
      const originalButton = document.querySelector('[data-pdf-button]') as HTMLButtonElement;
      if (originalButton) {
        originalButton.disabled = false;
        originalButton.innerHTML = '<svg class="h-5 w-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>Download PDF';
      }
      
      setIsPdfGenerating(false);
      setLoadingMessage('');
    }
  }, [enrichedReport]); // Dependencies for useCallback

  return (
    <div className="p-6 max-w-4xl mx-auto font-sans">
      {/* User Sidebar */}
      <UserSidebar 
        user={user} 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
      />
      
      {/* Header with User Profile */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-white flex-1 text-center">
          <span className="text-datadog-purple">Datadog</span> CSPM Report Generator
        </h1>
        {/* User Profile - clickable to open sidebar */}
        {user && (
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="ml-4 transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-datadog-purple rounded-full"
            aria-label="Open user profile"
          >
            <UserProfileCompact user={user} />
          </button>
        )}
      </div>
      
      <div className="bg-white/5 backdrop-blur-sm border border-datadog-purple/20 rounded-xl shadow-2xl p-6 sm:p-8">
        <div className="space-y-4">
            <div>
                <label htmlFor="region" className="block mb-2 text-sm font-medium text-slate-200">Datadog Region:</label>
                <select id="region" value={region} onChange={e => setRegion(e.target.value)} className="border p-2 rounded w-full bg-datadog-navy text-slate-100 border-datadog-purple/30 focus:ring-datadog-purple focus:border-datadog-purple focus:outline-none">
                  {Object.keys(REGIONS).map((key) => (
                    <option key={key} value={key}>{key.toUpperCase()}</option>
                  ))}
                </select>
            </div>
            <div>
                <label htmlFor="apiKey" className="block mb-2 text-sm font-medium text-slate-200">DD_API_KEY:</label>
                <input id="apiKey" type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} className="border p-2 rounded w-full bg-datadog-navy text-slate-100 border-datadog-purple/30 focus:ring-datadog-purple focus:border-datadog-purple focus:outline-none" placeholder="Your Datadog API Key" disabled={!useCustomKeys} />
            </div>
            <div>
                <label htmlFor="appKey" className="block mb-2 text-sm font-medium text-slate-200">DD_APP_KEY:</label>
                <input id="appKey" type="password" value={appKey} onChange={e => setAppKey(e.target.value)} className="border p-2 rounded w-full bg-datadog-navy text-slate-100 border-datadog-purple/30 focus:ring-datadog-purple focus:border-datadog-purple focus:outline-none" placeholder="Your Datadog App Key" disabled={!useCustomKeys} />
            </div>
            
            <div className="mt-4 flex items-center">
                <input 
                  id="useCustomKeys" 
                  type="checkbox" 
                  checked={useCustomKeys} 
                  onChange={e => setUseCustomKeys(e.target.checked)} 
                  className="mr-2 h-4 w-4 text-datadog-purple border-datadog-purple/30 rounded focus:ring-datadog-purple"
                />
                <label htmlFor="useCustomKeys" className="text-sm text-slate-200 cursor-pointer">
                  Use custom API keys (leave unchecked to use default backend keys)
                </label>
            </div>
        </div>

        {error && (
            <div className="mt-6 flex items-start p-4 rounded-lg bg-red-900/50 border border-red-500/50 text-red-300" role="alert">
                <ExclamationIcon className="h-5 w-5 mr-3 flex-shrink-0" aria-hidden="true" />
                <p className="text-sm">{error}</p>
            </div>
        )}
        
        <div className="mt-6 border-t border-datadog-purple/20 pt-6">
            {reportStage === 'initial' && (
              <button onClick={handleFetchPreview} disabled={isProcessing} className="w-full bg-gradient-to-r from-datadog-purple to-datadog-purple-dark hover:from-datadog-purple-dark hover:to-datadog-purple text-white px-4 py-3 rounded-lg transition-all shadow-lg hover:shadow-datadog-purple/50 disabled:opacity-50 disabled:cursor-not-allowed text-base font-semibold flex items-center justify-center">
                {isProcessing ? <SpinnerIcon className="h-5 w-5 mr-2"/> : null}
                {loading ? loadingMessage : 'Fetch Findings for Preview'}
              </button>
            )}

            {reportStage === 'preview' && (
              <div className="text-center">
                <p className="mb-4 text-slate-200">Found <span className="text-datadog-pink font-bold">{totalFindingsCount.toLocaleString()}</span> total findings. Showing all <span className="text-datadog-purple-light font-bold">{previewFindings.length.toLocaleString()}</span> in the table below.</p>
                <button onClick={handleGenerateFullReport} disabled={isProcessing} className="w-full bg-gradient-to-r from-datadog-pink to-datadog-purple hover:from-datadog-purple hover:to-datadog-pink text-white px-4 py-3 rounded-lg transition-all shadow-lg hover:shadow-datadog-pink/50 disabled:opacity-50 disabled:cursor-not-allowed text-base font-semibold flex items-center justify-center">
                  {isProcessing ? <SpinnerIcon className="h-5 w-5 mr-2"/> : null}
                  {isProcessing ? loadingMessage : `Generate Report`}
                </button>
              </div>
            )}
            
            {reportStage === 'complete' && !isProcessing && (
              <div className="text-center">
                <p className="text-lg text-datadog-pink font-semibold mb-4">✓ Your report is ready!</p>
                <button onClick={() => { setReportStage('initial'); setEnrichedReport(''); setError(null); setPreviewFindings([]) }} className="bg-datadog-navy hover:bg-datadog-purple text-white px-6 py-2 rounded-lg transition-all border border-datadog-purple/30 hover:border-datadog-purple text-base font-medium">
                    Start Over
                </button>
              </div>
            )}

            {isProcessing && reportStage !== 'preview' && reportStage !== 'complete' && (
                 <div className="text-center">
                    <button disabled className="w-full bg-gradient-to-r from-datadog-purple to-datadog-purple-dark text-white px-4 py-3 rounded-lg opacity-75 cursor-not-allowed text-base font-semibold flex items-center justify-center">
                        <SpinnerIcon className="h-5 w-5 mr-2"/>
                        {loadingMessage}
                    </button>
                </div>
            )}
        </div>
      </div>

      {reportStage === 'preview' && !isProcessing && <FindingsTableVirtualized findings={previewFindings} />}

      {isEnriching && (
          <div className="mt-8 text-center p-6 bg-white/5 rounded-xl border border-datadog-purple/30 shadow-lg" aria-live="polite">
              <SpinnerIcon className="h-8 w-8 mx-auto text-datadog-purple" />
              <p className="mt-2 text-slate-100 font-semibold">🤖 Datadog Bits is generating your report...</p>
              {enrichmentProgress.total > 0 && (
                <>
                  <div className="mt-4 w-full bg-datadog-navy rounded-full h-3 overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-datadog-purple to-datadog-pink h-3 rounded-full transition-all duration-300" 
                      style={{ width: `${(enrichmentProgress.current / enrichmentProgress.total) * 100}%` }}
                    ></div>
                  </div>
                  <p className="mt-2 text-sm text-slate-200">
                    Processing <span className="text-datadog-pink font-bold">{enrichmentProgress.current}</span> of <span className="text-datadog-purple-light font-bold">{enrichmentProgress.total}</span> rules...
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    <span className="text-datadog-pink font-bold">{Math.round((enrichmentProgress.current / enrichmentProgress.total) * 100)}%</span> complete
                  </p>
                </>
              )}
          </div>
      )}

      {reportStage === 'complete' && enrichedReport && !isProcessing && (
        <div className="mt-8" role="region" aria-labelledby="report-heading">
            <ReportDisplay markdownContent={enrichedReport} />
            <div className="mt-6 text-center">
                <button onClick={generatePDF} data-pdf-button className="bg-gradient-to-r from-datadog-pink to-datadog-purple hover:from-datadog-purple hover:to-datadog-pink text-white px-6 py-3 rounded-lg transition-all shadow-lg hover:shadow-datadog-pink/50 text-base font-semibold inline-flex items-center">
                    <DownloadIcon className="h-5 w-5 mr-2" />
                    Download Report as PDF
                </button>
            </div>
        </div>
      )}
    </div>
  );
}
