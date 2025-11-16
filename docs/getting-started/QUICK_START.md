# Quick Start Guide

## ⚡ Get Started in 3 Steps

### Step 1: Create `.env` file

Create a file named `.env` in the project root with your credentials:

```bash
# Copy this template and replace with your actual keys

DD_API_KEY=your_datadog_api_key_here
DD_APP_KEY=your_datadog_application_key_here
GEMINI_API_KEY=your_gemini_api_key_here
```

### Step 2: Start the Development Server

```bash
npm run dev
```

The app will be available at: **http://localhost:3000**

### Step 3: Generate Your Report

1. Open http://localhost:3000 in your browser
2. Select your Datadog region (default: US1)
3. Verify your credentials are loaded (fields should show dots)
4. Click **"Fetch Findings for Preview"**
5. Review the preview table with 5 sample findings
6. Click **"Generate Full Report"** to process all findings
7. Download your PDF report

---

## 🔑 Where to Get API Keys

### Datadog API Keys

1. Go to https://app.datadoghq.com/organization-settings/api-keys
2. Create a new **API Key**
3. Go to https://app.datadoghq.com/organization-settings/application-keys
4. Create a new **Application Key** with these scopes:
   - `security_monitoring_findings_read`
   - `security_monitoring_rules_read`

### Google Gemini API Key

1. Go to https://aistudio.google.com/app/apikey
2. Create a new API key
3. Copy and paste into `.env` file

---

## ✅ Test Your Setup

Run the API test script:

```bash
npm run test:api
```

Expected output:
```
✅ All Tests Completed Successfully!
📊 Total Findings: 1234
```

If you see errors:
- Check your API keys are correct
- Verify you selected the right region
- Ensure CSM Pro is enabled in Datadog
- Check the keys have the required permissions

---

## 📊 What Reports Include

Your CSPM report will contain:

### CSPM Findings
- ☁️ AWS misconfigurations (S3, EC2, IAM, etc.)
- ☁️ Azure misconfigurations
- ☁️ GCP misconfigurations

### KSPM Findings
- 🚢 Kubernetes security issues
- 🔐 RBAC misconfigurations
- 🌐 Network policy violations
- 🔒 Pod security problems

### For Each Finding
- ✅ Clear explanation of the issue
- ✅ Step-by-step remediation guide
- ✅ Affected resource details
- ✅ Compliance framework mappings

---

## 🔍 Troubleshooting

### "Error: 401"
- Your API keys are invalid or missing
- Check the `.env` file exists and has correct keys
- Restart the dev server after creating `.env`

### "No findings were found"
- CSM Pro might not be enabled
- No resources are being monitored yet
- All your resources are secure (good news!)

### "Failed to fetch details for rule"
- This is usually okay, the app will skip that rule
- Check browser console for details

---

## 📚 More Information

- **Full Testing Guide**: See `TESTING.md`
- **API Documentation**: See `DATADOG_API_REFERENCE.md`
- **API Correctness Review**: See `API_ANALYSIS.md`
- **Test Report**: See `TEST_REPORT.md`

---

## 🎯 Next Steps

Once your report is generated:

1. Review security findings
2. Prioritize by severity (Critical → High → Medium → Low)
3. Follow remediation steps
4. Re-run report to track progress
5. Schedule regular reports

---

## 💡 Pro Tips

- **Filter large reports**: The app caps at 1000 findings for performance
- **Multiple regions**: Test each region if you have multi-region deployments
- **Share reports**: PDF reports are perfect for security reviews
- **Automate**: Consider setting up scheduled report generation

---

**Need Help?**

Check the comprehensive documentation in the `TESTING.md` file or review the `TEST_REPORT.md` for detailed test results.

Happy securing! 🔒

