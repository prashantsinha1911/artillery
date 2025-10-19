# MWA Load Test Analyzer

An automated performance analysis and reporting system for Lululemon's `perform.lululemon.com` environment, providing before/after deployment comparisons and unbiased performance insights.

## 🚀 Overview

The MWA Load Test Analyzer processes Artillery load test results to provide comprehensive performance analysis with visual dashboards, automated regression detection, and GitLab Pages reporting.

## ✨ Key Features

- **Before/After Deployment Comparison**: Compare performance metrics across deployments
- **Automated Performance Insights**: AI-powered analysis with improvement/degradation detection
- **Interactive Dashboard**: Lululemon-branded dark mode interface with real-time charts
- **GitLab Pages Integration**: Automated report deployment and hosting
- **Comprehensive Metrics**: Response times, throughput, error rates, and reliability analysis

## 📊 Supported Environments

- **perform**: Main performance environment
- **perform-use1**: US East 1 region
- **perform-usw2**: US West 2 region  
- **beta-use1**: Beta environment US East 1
- **beta-usw2**: Beta environment US West 2
- **stage**: Staging environment

## 🔧 Quick Start

### 1. Environment Setup

```bash
# Install dependencies
pnpm install

# Set required tokens
export X_LLL_ACCESS_TOKEN_PERFORM="your_token"
export X_LLL_ACCESS_TOKEN_STAGE="your_token"
```

### 2. Running Load Tests

Use GitLab CI manual jobs for controlled before/after testing:

```bash
# Before deployment - run these manually in GitLab
- load_test_before_perform
- load_test_before_perform_use1
- load_test_before_perform_usw2
- load_test_before_beta_use1
- load_test_before_beta_usw2
- load_test_before_stage

# After deployment - run these manually after changes
- load_test_after_perform
- load_test_after_perform_use1
- load_test_after_perform_usw2
- load_test_after_beta_use1
- load_test_after_beta_usw2
- load_test_after_stage
```

### 3. View Analysis

The dashboard automatically deploys to GitLab Pages:

- 🌐 **Live Dashboard**: `https://your-project.gitlab.io/`
- 📈 **Performance Comparison**: Before vs After metrics
- 🎯 **Impact Analysis**: Customer experience insights

## 📈 Dashboard Features

### Performance Metrics

- **Response Time Analysis**: Average, P95, P99 comparisons
- **Throughput Monitoring**: Request rate changes
- **Error Rate Tracking**: Reliability improvements/degradations
- **Request Volume**: Load capacity analysis

### Visualizations

- **Interactive Charts**: Chart.js-powered response time and throughput graphs
- **Scenario Breakdown**: Individual environment performance
- **Status Indicators**: Color-coded health status
- **Percentage Changes**: Clear improvement/degradation indicators

### Analysis Engine

- **Performance Scoring**: Overall deployment impact assessment
- **Automated Insights**: AI-generated recommendations
- **Customer Impact**: Business-focused performance analysis
- **Trend Detection**: Historical performance tracking

## 🔄 CI/CD Pipeline

The system includes a comprehensive GitLab CI pipeline with proper job dependencies and manual control:

### Pipeline Stages

```yaml
stages:
  - test                    # Basic EFS testing
  - load_test_before       # Pre-deployment baseline tests  
  - load_test_after        # Post-deployment comparison tests
  - process_reports        # Automated analysis and dashboard generation
  - deploy                 # GitLab Pages deployment
```

### Job Dependencies

**Load Test Jobs (Manual)**:

- All testing jobs are manual to provide full control over when tests run
- Before and after jobs can be run independently based on deployment schedule

**Report Processing**:

- `process_reports` job waits for any completed test jobs (optional dependencies)
- Processes available data from both before/after directories
- Generates comparison analysis and dashboard

**Pages Deployment**:

- `pages` job waits for `process_reports` to complete
- Deploys updated dashboard to GitLab Pages
- Only runs when analysis is ready

### Usage Workflow

1. **Pre-Deployment**: Run any combination of "before" jobs to establish baseline
2. **Deploy Changes**: Perform your application deployment
3. **Post-Deployment**: Run corresponding "after" jobs to measure impact
4. **Generate Reports**: Manually trigger `process_reports` to analyze results
5. **View Dashboard**: Manually trigger `pages` to update the live dashboard

### Manual Job Benefits

✅ **Controlled Execution**: Run tests only when needed  
✅ **Resource Efficiency**: No unnecessary test runs  
✅ **Flexible Scheduling**: Match your deployment timeline  
✅ **Selective Testing**: Choose specific environments to test  
✅ **Proper Dependencies**: Reports only process after tests complete

1. **Before Tests**: Manual jobs for pre-deployment baseline
2. **After Tests**: Manual jobs for post-deployment comparison
3. **Report Processing**: Automated metric extraction and analysis
4. **Pages Deployment**: Dashboard hosting and updates

## 📁 Project Structure

```text
mwa-load-analyzer/
├── public/                     # GitLab Pages dashboard
│   ├── index.html             # Lululemon-branded UI
│   ├── analyzer.js            # Performance analysis logic
│   └── data/                  # Generated comparison data
├── scripts/
│   └── process-reports.sh     # Report processing automation
├── artillery-tests/
│   ├── scenarios/EFS-off-funnel/  # Load test configurations
│   └── reports/               # Before/after test results
│       ├── before/            # Pre-deployment reports
│       └── after/             # Post-deployment reports
└── .gitlab-ci.yml            # CI/CD pipeline configuration
```

## 🎯 Performance Analysis

### Improvement Detection ✅

- Response time reductions
- Throughput increases
- Error rate decreases
- Customer experience enhancements

### Regression Alerts ⚠️

- Performance degradations
- Capacity reductions
- Reliability issues
- Customer impact concerns

### Threshold Classification

- **🟢 Significant Improvement**: >10% positive change
- **🟡 Moderate Change**: 2-10% change
- **🔴 Requires Attention**: >5% degradation

## 📊 Report Features

- **Executive Summary**: High-level performance impact
- **Detailed Metrics**: Comprehensive before/after comparison
- **Visual Trends**: Interactive charts and graphs
- **Export Options**: JSON report downloads
- **Auto-refresh**: Real-time dashboard updates

## 🛠️ Dependencies

- **Artillery v2+**: Load testing framework
- **Node.js v20+**: Runtime environment
- **Chart.js**: Interactive visualizations
- **GitLab Pages**: Report hosting
- **jq & bc**: Report processing utilities

## 📞 Support

For questions about the MWA Load Test Analyzer:

1. Review GitLab CI pipeline logs
2. Check environment variable configuration
3. Verify Artillery report generation
4. Examine dashboard console for errors

## 🔗 Related Documentation

- [Artillery Documentation](https://artillery.io/)
- [GitLab Pages Setup](https://docs.gitlab.com/ee/user/project/pages/)
- [Lululemon Performance Standards](https://confluence.lululemon.com/)
