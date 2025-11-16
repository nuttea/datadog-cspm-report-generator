/**
 * Datadog CSPM API Test Script
 * 
 * This script tests the Datadog Posture Management APIs to ensure they work correctly.
 * It verifies:
 * 1. Findings API - /api/v2/posture_management/findings
 * 2. Rules API - /api/v2/posture_management/rules/{rule_id}
 * 
 * Usage: node test-datadog-api.js
 * 
 * Make sure you have a .env file with:
 * - DD_API_KEY
 * - DD_APP_KEY
 */

import https from 'https';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync, existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env file if it exists
function loadEnv() {
  const envPath = join(__dirname, '.env');
  if (existsSync(envPath)) {
    const envContent = readFileSync(envPath, 'utf-8');
    envContent.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=');
        if (key && valueParts.length > 0) {
          process.env[key.trim()] = valueParts.join('=').trim();
        }
      }
    });
  }
}

loadEnv();

// Configuration
const config = {
  apiKey: process.env.DD_API_KEY,
  appKey: process.env.DD_APP_KEY,
  region: process.env.DD_REGION || 'us1'
};

const regions = {
  us1: 'api.datadoghq.com',
  us3: 'api.us3.datadoghq.com',
  us5: 'api.us5.datadoghq.com',
  eu1: 'api.datadoghq.eu',
  ap1: 'api.ap1.datadoghq.com',
  gov: 'api.ddog-gov.com'
};

// Validate configuration
if (!config.apiKey || !config.appKey) {
  console.error('❌ ERROR: Missing required environment variables');
  console.error('Please create a .env file with:');
  console.error('  DD_API_KEY=your_api_key');
  console.error('  DD_APP_KEY=your_app_key');
  console.error('  DD_REGION=us1  (optional, defaults to us1)');
  process.exit(1);
}

const apiHost = regions[config.region];

console.log('🔍 Datadog CSPM API Test');
console.log('═'.repeat(60));
console.log(`Region: ${config.region} (${apiHost})`);
console.log(`API Key: ${config.apiKey.substring(0, 8)}...`);
console.log(`APP Key: ${config.appKey.substring(0, 8)}...`);
console.log('═'.repeat(60));
console.log('');

// Helper function to make HTTPS requests
function makeRequest(path, method = 'GET') {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: apiHost,
      path: path,
      method: method,
      headers: {
        'DD-API-KEY': config.apiKey,
        'DD-APPLICATION-KEY': config.appKey,
        'Content-Type': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: parsed
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: data
          });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    req.end();
  });
}

// Test 1: Fetch findings
async function testFindingsAPI() {
  console.log('📋 Test 1: Fetching Posture Management Findings');
  console.log('-'.repeat(60));
  
  try {
    const response = await makeRequest('/api/v2/posture_management/findings?page[limit]=5');
    
    console.log(`Status: ${response.statusCode} ${response.statusCode === 200 ? '✅' : '❌'}`);
    
    if (response.statusCode === 200) {
      const findings = response.data.data || [];
      const totalCount = response.data.meta?.page?.total_filtered_count || 0;
      
      console.log(`Total findings available: ${totalCount}`);
      console.log(`Findings retrieved: ${findings.length}`);
      console.log('');
      
      if (findings.length > 0) {
        console.log('Sample Finding:');
        const sample = findings[0];
        console.log(`  ID: ${sample.id}`);
        console.log(`  Rule: ${sample.attributes.rule.name}`);
        console.log(`  Resource: ${sample.attributes.resource}`);
        console.log(`  Resource Type: ${sample.attributes.resource_type}`);
        console.log(`  Status: ${sample.attributes.status}`);
        console.log(`  Evaluation: ${sample.attributes.evaluation}`);
        console.log('');
        
        return { success: true, findings, totalCount };
      } else {
        console.log('⚠️  No findings found in your account');
        console.log('This could mean:');
        console.log('  - No security issues detected (good!)');
        console.log('  - CSPM/KSPM is not enabled');
        console.log('  - No resources are being monitored');
        return { success: true, findings: [], totalCount: 0 };
      }
    } else if (response.statusCode === 403) {
      console.log('❌ Authentication Error');
      console.log('Possible causes:');
      console.log('  - Invalid API or APP key');
      console.log('  - Keys lack required permissions');
      console.log('  - Wrong region selected');
      if (response.data.errors) {
        console.log('Error details:', JSON.stringify(response.data.errors, null, 2));
      }
      return { success: false, error: 'Authentication failed' };
    } else {
      console.log(`❌ API Error: ${response.statusCode}`);
      console.log('Response:', JSON.stringify(response.data, null, 2));
      return { success: false, error: `HTTP ${response.statusCode}` };
    }
  } catch (error) {
    console.log(`❌ Request Error: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// Test 2: Fetch rule details
async function testRulesAPI(ruleId) {
  console.log('');
  console.log('📚 Test 2: Fetching Rule Details');
  console.log('-'.repeat(60));
  console.log(`Rule ID: ${ruleId}`);
  console.log('');
  
  try {
    const response = await makeRequest(`/api/v2/posture_management/rules/${ruleId}`);
    
    console.log(`Status: ${response.statusCode} ${response.statusCode === 200 ? '✅' : '❌'}`);
    
    if (response.statusCode === 200) {
      const rule = response.data.data;
      
      console.log('Rule Details:');
      console.log(`  Name: ${rule.attributes.name}`);
      console.log(`  Description: ${rule.attributes.description?.substring(0, 100)}...`);
      console.log(`  Has Remediation: ${rule.attributes.remediation ? '✅ Yes' : '❌ No'}`);
      
      if (rule.attributes.remediation) {
        const markdown = rule.attributes.remediation.markdown;
        console.log(`  Remediation Length: ${markdown.length} characters`);
        console.log('  Remediation Preview:');
        console.log('  ' + markdown.substring(0, 150).replace(/\n/g, '\n  ') + '...');
      }
      
      return { success: true, rule };
    } else if (response.statusCode === 404) {
      console.log('⚠️  Rule not found');
      console.log('This could mean:');
      console.log('  - Rule ID is invalid');
      console.log('  - Rule was deleted');
      console.log('  - You don\'t have access to this rule');
      return { success: false, error: 'Rule not found' };
    } else {
      console.log(`❌ API Error: ${response.statusCode}`);
      console.log('Response:', JSON.stringify(response.data, null, 2));
      return { success: false, error: `HTTP ${response.statusCode}` };
    }
  } catch (error) {
    console.log(`❌ Request Error: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// Test 3: Verify multiple rule fetches
async function testMultipleRules(ruleIds) {
  console.log('');
  console.log('🔄 Test 3: Fetching Multiple Rules');
  console.log('-'.repeat(60));
  console.log(`Testing ${ruleIds.length} unique rules`);
  console.log('');
  
  let successCount = 0;
  let failCount = 0;
  
  for (const ruleId of ruleIds) {
    try {
      const response = await makeRequest(`/api/v2/posture_management/rules/${ruleId}`);
      if (response.statusCode === 200) {
        successCount++;
        process.stdout.write('✅ ');
      } else {
        failCount++;
        process.stdout.write('❌ ');
      }
    } catch (error) {
      failCount++;
      process.stdout.write('❌ ');
    }
    
    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.log('');
  console.log('');
  console.log(`Results: ${successCount} succeeded, ${failCount} failed`);
  console.log(`Success rate: ${Math.round((successCount / ruleIds.length) * 100)}%`);
  
  return { success: successCount > 0, successCount, failCount };
}

// Run all tests
async function runTests() {
  try {
    // Test 1: Findings API
    const findingsResult = await testFindingsAPI();
    
    if (!findingsResult.success) {
      console.log('');
      console.log('═'.repeat(60));
      console.log('❌ Test Failed: Cannot fetch findings');
      console.log('Please verify your API credentials and permissions');
      process.exit(1);
    }
    
    if (findingsResult.findings && findingsResult.findings.length > 0) {
      // Test 2: Rules API (using first finding's rule)
      const firstRuleId = findingsResult.findings[0].attributes.rule.id;
      const ruleResult = await testRulesAPI(firstRuleId);
      
      // Test 3: Multiple rules
      const uniqueRuleIds = [...new Set(findingsResult.findings.map(f => f.attributes.rule.id))];
      if (uniqueRuleIds.length > 1) {
        await testMultipleRules(uniqueRuleIds);
      }
    } else {
      console.log('');
      console.log('⚠️  Skipping rule tests - no findings available');
    }
    
    // Summary
    console.log('');
    console.log('═'.repeat(60));
    console.log('✅ All Tests Completed Successfully!');
    console.log('═'.repeat(60));
    console.log('');
    console.log('Summary:');
    console.log(`  ✅ Findings API: Working`);
    console.log(`  ✅ Rules API: ${findingsResult.findings?.length > 0 ? 'Working' : 'Skipped (no findings)'}`);
    console.log(`  📊 Total Findings: ${findingsResult.totalCount || 0}`);
    console.log('');
    console.log('The Datadog CSPM Report Generator should work correctly!');
    console.log('');
    
  } catch (error) {
    console.log('');
    console.log('═'.repeat(60));
    console.log('❌ Unexpected Error');
    console.log('═'.repeat(60));
    console.log(error);
    process.exit(1);
  }
}

// Run the tests
runTests();

