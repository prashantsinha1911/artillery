// Auto-generated data for MWA Load Test Analyzer - Before/After Comparison
// Generated at: Data will be populated when tests are run
window.loadTestData = {
    // Identity Test Suite Data
    identity: {
        before: null,
        after: null,
        comparison: null
    },
    
    // Off-Funnel Test Suite Data
    "off-funnel": {
        before: null,
        after: null,
        comparison: null
    },
    
    // Upper-Funnel Test Suite Data
    "upper-funnel": {
        before: null,
        after: null,
        comparison: null
    },
    
    // Metadata and Processing Information
    metadata: {
        "generated_at": "No data available",
        "processing_summary": {
            "total_test_suites": 3,
            "total_scenarios_expected": 0,
            "test_suites": {
                "identity": {
                    "scenarios": [],
                    "before_available": false,
                    "after_available": false,
                    "comparison_available": false
                },
                "off_funnel": {
                    "scenarios": [],
                    "before_available": false,
                    "after_available": false,
                    "comparison_available": false
                },
                "upper_funnel": {
                    "scenarios": [],
                    "before_available": false,
                    "after_available": false,
                    "comparison_available": false
                }
            }
        },
        "version": "2.0.0"
    },
    
    // Generation timestamp
    lastUpdated: null,
    generatedInPST: "No data available",
    
    // Comprehensive Report Summary
    reportSummary: {
        identity: {
            name: "Identity Load Tests",
            description: "Authentication and user management performance tests",
            scenarios: []
        },
        offFunnel: {
            name: "Off-Funnel Load Tests",
            description: "Core customer journey performance tests covering product browsing, search, and checkout flows",
            scenarios: []
        },
        upperFunnel: {
            name: "Upper-Funnel Load Tests", 
            description: "Early customer engagement tests covering homepage, category pages, and product discovery",
            scenarios: []
        }
    },
    
    // Data Quality Assessment
    dataQuality: {
        identity: {
            beforeDataQuality: 0,
            afterDataQuality: 0
        },
        offFunnel: {
            beforeDataQuality: 0,
            afterDataQuality: 0
        },
        upperFunnel: {
            beforeDataQuality: 0,
            afterDataQuality: 0
        }
    }
};

// Helper functions for accessing data
window.loadTestData.getTestSuiteData = function(testSuite, timeframe) {
    return this[testSuite] && this[testSuite][timeframe] || null;
};

window.loadTestData.getAllScenarios = function(testSuite) {
    const data = this.getTestSuiteData(testSuite, 'before') || this.getTestSuiteData(testSuite, 'after');
    return data && data.scenarios ? Object.keys(data.scenarios) : [];
};

window.loadTestData.getScenarioMetrics = function(testSuite, timeframe, scenario) {
    const data = this.getTestSuiteData(testSuite, timeframe);
    return data && data.scenarios && data.scenarios[scenario] || null;
};

window.loadTestData.hasCompleteData = function(testSuite) {
    const before = this.getTestSuiteData(testSuite, 'before');
    const after = this.getTestSuiteData(testSuite, 'after');
    return before && after && 
           before.summary && after.summary &&
           before.summary.data_quality && after.summary.data_quality &&
           before.summary.data_quality.has_all_scenarios && 
           after.summary.data_quality.has_all_scenarios;
};

console.log('🚀 MWA Load Test Data initialized - no test data available yet');
console.log('📊 Available test suites: identity, off-funnel, upper-funnel');
console.log('� Run load tests to populate data');
