#!/bin/bash

# Load Test Report Processor - Before/After Comparison
# Processes Artillery JSON reports and generates before/after comparison data

REPORT_DIR_IDENTITY="artillery-tests/reports/identity"
REPORT_DIR_OFF="artillery-tests/reports/off-funnel"
REPORT_DIR_UPPER="artillery-tests/reports/upper-funnel"
OUTPUT_DIR="public/data"

# Create directories
mkdir -p "$OUTPUT_DIR/identity"
mkdir -p "$OUTPUT_DIR/off-funnel"
mkdir -p "$OUTPUT_DIR/upper-funnel"

echo "🔄 Processing Identity, Off-Funnel & Upper-Funnel Before/After Load Test Reports..."

# Function to get PST timestamp
get_pst_timestamp() {
    TZ='America/Los_Angeles' date '+%Y-%m-%d %H:%M:%S PST'
}

# Function to get file modification time in PST
get_file_pst_time() {
    local file="$1"
    if [[ -f "$file" ]]; then
        TZ='America/Los_Angeles' date -r "$file" '+%Y-%m-%d %H:%M:%S PST'
    else
        echo "File not found"
    fi
}

# Function to extract metrics from Artillery JSON report
extract_metrics() {
    local file="$1"
    local scenario_name="$2"
    
    if [[ ! -f "$file" ]]; then
        echo "❌ Report file not found: $file"
        return 1
    fi

    echo "📊 Processing: $scenario_name"
    
    # Extract key metrics using jq
    local avg_response_time=$(jq -r '.aggregate.http_req_duration.avg // 0' "$file")
    local p95_response_time=$(jq -r '.aggregate.http_req_duration.p95 // 0' "$file") 
    local p99_response_time=$(jq -r '.aggregate.http_req_duration.p99 // 0' "$file")
    local min_response_time=$(jq -r '.aggregate.http_req_duration.min // 0' "$file")
    local max_response_time=$(jq -r '.aggregate.http_req_duration.max // 0' "$file")
    
    local total_requests=$(jq -r '.aggregate.http_reqs.count // 0' "$file")
    local request_rate=$(jq -r '.aggregate.http_reqs.rate // 0' "$file")
    local error_rate=$(jq -r '.aggregate.http_req_failed.rate // 0' "$file")
    
    local max_vus=$(jq -r '.aggregate.vus_max.max // 0' "$file")
    local avg_iteration_duration=$(jq -r '.aggregate.iteration_duration.avg // 0' "$file")
    
    # Create JSON object for this scenario
    cat << EOF
{
    "scenario": "$scenario_name",
    "timestamp": "$(date -Iseconds)",
    "metrics": {
        "http_req_duration": {
            "avg": $avg_response_time,
            "min": $min_response_time,
            "max": $max_response_time,
            "p95": $p95_response_time,
            "p99": $p99_response_time
        },
        "http_reqs": {
            "count": $total_requests,
            "rate": $request_rate
        },
        "http_req_failed": {
            "rate": $error_rate
        },
        "vus": {
            "max": $max_vus
        },
        "iteration_duration": {
            "avg": $avg_iteration_duration
        }
    }
}
EOF
}

# Function to process scenario reports for a specific timeframe and test suite
process_timeframe() {
    local timeframe="$1"  # "before" or "after"
    local test_suite="$2" # "efs" or "efs-upper"
    local input_dir="$3"
    local output_file="$4"
    
    echo "📈 Processing $test_suite $timeframe reports from $input_dir"
    
    # Define scenarios based on test suite
    local SCENARIOS=()
    if [[ "$test_suite" == "identity" ]]; then
        SCENARIOS=("perform" "perform-use1" "perform-usw2" "beta-use1" "beta-usw2" "prod-use1" "prod-usw2" "stage" "stage-origin" "shop" "shop-origin")
    else
        # off-funnel and upper-funnel use same scenarios
        SCENARIOS=("perform" "perform-use1" "perform-usw2" "beta-use1" "beta-usw2" "stage" "shop")
    fi
    
    # Track which scenarios were found and processed
    local found_scenarios=""
    local processed_scenarios=""
    
    # Find the most recent report file to get the real data timestamp
    local newest_file=""
    local newest_time=0
    for scenario in "${SCENARIOS[@]}"; do
        report_file="$input_dir/report-${scenario}-${timeframe}.json"
        if [[ -f "$report_file" ]]; then
            found_scenarios="$found_scenarios $scenario"
            file_time=$(stat -f %m "$report_file" 2>/dev/null || echo 0)
            if [[ $file_time -gt $newest_time ]]; then
                newest_time=$file_time
                newest_file="$report_file"
            fi
        fi
    done
    
    local real_data_timestamp="No real data available"
    if [[ -n "$newest_file" ]]; then
        real_data_timestamp=$(get_file_pst_time "$newest_file")
    fi
    
    # Log found scenarios
    echo "📋 Found scenarios for $test_suite $timeframe:"
    for scenario in "${SCENARIOS[@]}"; do
        if [[ "$found_scenarios" == *" $scenario"* ]] || [[ "$found_scenarios" == "$scenario"* ]]; then
            echo "   ✅ $scenario"
        else
            echo "   ❌ $scenario (missing)"
        fi
    done
    
    TIMEFRAME_DATA=$(cat << EOF
{
    "timestamp": "$(get_pst_timestamp)",
    "real_data_timestamp": "$real_data_timestamp",
    "test_suite": "$test_suite",
    "timeframe": "$timeframe",
    "scenarios": {},
    "scenario_count": {
        "expected": ${#SCENARIOS[@]},
        "found": $(echo $found_scenarios | wc -w | tr -d ' '),
        "processed": 0
    },
    "summary": {},
    "report_details": {}
}
EOF
    )
    
    echo "$TIMEFRAME_DATA" > "$output_file"
    
    total_requests=0
    total_response_time=0
    total_error_rate=0
    total_throughput=0
    scenario_count=0
    
    for scenario in "${SCENARIOS[@]}"; do
        report_file="$input_dir/report-${scenario}-${timeframe}.json"
        
        if [[ -f "$report_file" ]]; then
            echo "📈 Processing $test_suite $timeframe $scenario..."
            
            # Extract metrics
            scenario_data=$(extract_metrics "$report_file" "$scenario")
            
            if [[ $? -eq 0 ]]; then
                processed_scenarios="$processed_scenarios $scenario"
                
                # Add to timeframe data using jq
                TIMEFRAME_DATA=$(echo "$TIMEFRAME_DATA" | jq --argjson scenario_data "$scenario_data" \
                    '.scenarios[$scenario_data.scenario] = $scenario_data.metrics')
                
                # Add report file details
                file_size=$(stat -f%z "$report_file" 2>/dev/null || echo 0)
                file_mod_time=$(get_file_pst_time "$report_file")
                
                TIMEFRAME_DATA=$(echo "$TIMEFRAME_DATA" | jq \
                    --arg scenario "$scenario" \
                    --arg file_path "$report_file" \
                    --arg file_size "$file_size" \
                    --arg mod_time "$file_mod_time" \
                    '.report_details[$scenario] = {
                        "file_path": $file_path,
                        "file_size_bytes": ($file_size | tonumber),
                        "modification_time": $mod_time,
                        "status": "processed"
                    }')
                
                # Accumulate for summary
                avg_rt=$(echo "$scenario_data" | jq -r '.metrics.http_req_duration.avg')
                req_count=$(echo "$scenario_data" | jq -r '.metrics.http_reqs.count')
                req_rate=$(echo "$scenario_data" | jq -r '.metrics.http_reqs.rate')
                err_rate=$(echo "$scenario_data" | jq -r '.metrics.http_req_failed.rate')
                
                total_requests=$((total_requests + req_count))
                total_response_time=$(echo "scale=2; $total_response_time + $avg_rt" | bc -l)
                total_error_rate=$(echo "scale=4; $total_error_rate + $err_rate" | bc -l)
                total_throughput=$(echo "scale=2; $total_throughput + $req_rate" | bc -l)
                scenario_count=$((scenario_count + 1))
            fi
        else
            echo "⚠️  Report not found for $test_suite $timeframe $scenario: $report_file"
            
            # Add missing report details
            TIMEFRAME_DATA=$(echo "$TIMEFRAME_DATA" | jq \
                --arg scenario "$scenario" \
                --arg file_path "$report_file" \
                '.report_details[$scenario] = {
                    "file_path": $file_path,
                    "file_size_bytes": 0,
                    "modification_time": "File not found",
                    "status": "missing"
                }')
        fi
    done
    
    # Update scenario count
    TIMEFRAME_DATA=$(echo "$TIMEFRAME_DATA" | jq \
        --argjson processed_count "$scenario_count" \
        '.scenario_count.processed = $processed_count')
    
    # Calculate summary metrics
    if [[ $scenario_count -gt 0 ]]; then
        avg_response_time=$(echo "scale=2; $total_response_time / $scenario_count" | bc -l)
        avg_error_rate=$(echo "scale=4; $total_error_rate / $scenario_count" | bc -l)
        
        # Add summary to timeframe data
        TIMEFRAME_DATA=$(echo "$TIMEFRAME_DATA" | jq \
            --argjson total_requests "$total_requests" \
            --argjson avg_response_time "$avg_response_time" \
            --argjson error_rate "$avg_error_rate" \
            --argjson total_throughput "$total_throughput" \
            --argjson scenario_count "$scenario_count" \
            '.summary = {
                "total_requests": $total_requests,
                "avg_response_time": $avg_response_time,
                "error_rate": $error_rate,
                "total_throughput": $total_throughput,
                "scenarios_processed": $scenario_count,
                "data_quality": {
                    "completeness_percentage": (($scenario_count / ($expected_scenarios | length)) * 100),
                    "has_all_scenarios": ($scenario_count == ($expected_scenarios | length))
                }
            }' \
            --argjson expected_scenarios "$(printf '%s\n' "${SCENARIOS[@]}" | jq -R . | jq -s .)"))
    else
        echo "❌ No scenarios were successfully processed for $test_suite $timeframe"
        TIMEFRAME_DATA=$(echo "$TIMEFRAME_DATA" | jq \
            '.summary = {
                "total_requests": 0,
                "avg_response_time": 0,
                "error_rate": 0,
                "total_throughput": 0,
                "scenarios_processed": 0,
                "data_quality": {
                    "completeness_percentage": 0,
                    "has_all_scenarios": false
                }
            }' \
            --argjson expected_scenarios "$(printf '%s\n' "${SCENARIOS[@]}" | jq -R . | jq -s .)")
    fi
    
    # Save timeframe data
    echo "$TIMEFRAME_DATA" | jq '.' > "$output_file"
    echo "✅ $test_suite $timeframe data saved to $output_file"
    echo "📊 Processed ${scenario_count}/${#SCENARIOS[@]} scenarios ($(echo $found_scenarios | wc -w | tr -d ' ') found)"
    echo "🕒 Real data timestamp ($timeframe): $real_data_timestamp"
    
    # Log processing summary
    echo "📋 Processing summary for $test_suite $timeframe:"
    for scenario in "${SCENARIOS[@]}"; do
        if [[ "$processed_scenarios" == *" $scenario"* ]] || [[ "$processed_scenarios" == "$scenario"* ]]; then
            echo "   ✅ $scenario - Successfully processed"
        elif [[ "$found_scenarios" == *" $scenario"* ]] || [[ "$found_scenarios" == "$scenario"* ]]; then
            echo "   ⚠️  $scenario - Found but failed to process"
        else
            echo "   ❌ $scenario - Report file missing"
        fi
    done
}

# Process all three test suites
for test_suite in "identity" "off-funnel" "upper-funnel"; do
    if [[ "$test_suite" == "identity" ]]; then
        REPORT_DIR="$REPORT_DIR_IDENTITY"
        suite_name="Identity"
    elif [[ "$test_suite" == "off-funnel" ]]; then
        REPORT_DIR="$REPORT_DIR_OFF"
        suite_name="Off-Funnel"
    else
        REPORT_DIR="$REPORT_DIR_UPPER"
        suite_name="Upper-Funnel"
    fi
    
    BEFORE_DIR="$REPORT_DIR/before"
    AFTER_DIR="$REPORT_DIR/after"
    SUITE_OUTPUT="$OUTPUT_DIR/$test_suite"
    
    echo "🔄 Processing $suite_name reports..."
    
    # Process before and after reports for this test suite
    if [[ -d "$BEFORE_DIR" ]]; then
        process_timeframe "before" "$test_suite" "$BEFORE_DIR" "$SUITE_OUTPUT/before.json"
    else
        echo "⚠️  Before directory not found for $suite_name: $BEFORE_DIR"
    fi

    if [[ -d "$AFTER_DIR" ]]; then
        process_timeframe "after" "$test_suite" "$AFTER_DIR" "$SUITE_OUTPUT/after.json"
    else
        echo "⚠️  After directory not found for $suite_name: $AFTER_DIR"
    fi

    # Generate comparison analysis for this test suite
    echo "📊 Generating $suite_name before/after comparison analysis..."

    if [[ -f "$SUITE_OUTPUT/before.json" && -f "$SUITE_OUTPUT/after.json" ]]; then
        comparison_report=$(jq -n \
            --slurpfile before "$SUITE_OUTPUT/before.json" \
            --slurpfile after "$SUITE_OUTPUT/after.json" \
            '{
                "timestamp": now | strftime("%Y-%m-%dT%H:%M:%SZ"),
                "test_suite": "'$test_suite'",
                "before": $before[0],
                "after": $after[0],
                "analysis": {
                    "overall_performance_change": {},
                    "scenario_comparisons": {},
                    "recommendations": []
                }
            }')

        # Calculate performance changes
        comparison_report=$(echo "$comparison_report" | jq '
            .analysis.overall_performance_change = {
                "response_time_change": ((.after.summary.avg_response_time - .before.summary.avg_response_time) / .before.summary.avg_response_time * 100),
                "throughput_change": ((.after.summary.total_throughput - .before.summary.total_throughput) / .before.summary.total_throughput * 100),
                "error_rate_change": ((.after.summary.error_rate - .before.summary.error_rate) / .before.summary.error_rate * 100),
                "requests_change": ((.after.summary.total_requests - .before.summary.total_requests) / .before.summary.total_requests * 100)
            }
        ')

        echo "$comparison_report" | jq '.' > "$SUITE_OUTPUT/comparison.json"
        
        echo "✅ $suite_name comparison analysis complete!"
    else
        echo "❌ Cannot generate $suite_name comparison - missing before or after data"
    fi
done

# Create a data.js file for the web interface with both test suites
echo "📄 Creating data.js for web interface..."

# Generate comprehensive metadata
METADATA=$(cat << EOF
{
    "generated_at": "$(get_pst_timestamp)",
    "processing_summary": {
        "total_test_suites": 3,
        "total_scenarios_expected": 25,
        "test_suites": {
            "identity": {
                "scenarios": ["perform", "perform-use1", "perform-usw2", "beta-use1", "beta-usw2", "prod-use1", "prod-usw2", "stage", "stage-origin", "shop", "shop-origin"],
                "before_available": $(test -f "$OUTPUT_DIR/identity/before.json" && echo true || echo false),
                "after_available": $(test -f "$OUTPUT_DIR/identity/after.json" && echo true || echo false),
                "comparison_available": $(test -f "$OUTPUT_DIR/identity/comparison.json" && echo true || echo false)
            },
            "off_funnel": {
                "scenarios": ["perform", "perform-use1", "perform-usw2", "beta-use1", "beta-usw2", "stage", "shop"],
                "before_available": $(test -f "$OUTPUT_DIR/off-funnel/before.json" && echo true || echo false),
                "after_available": $(test -f "$OUTPUT_DIR/off-funnel/after.json" && echo true || echo false),
                "comparison_available": $(test -f "$OUTPUT_DIR/off-funnel/comparison.json" && echo true || echo false)
            },
            "upper_funnel": {
                "scenarios": ["perform", "perform-use1", "perform-usw2", "beta-use1", "beta-usw2", "stage", "shop"],
                "before_available": $(test -f "$OUTPUT_DIR/upper-funnel/before.json" && echo true || echo false),
                "after_available": $(test -f "$OUTPUT_DIR/upper-funnel/after.json" && echo true || echo false),
                "comparison_available": $(test -f "$OUTPUT_DIR/upper-funnel/comparison.json" && echo true || echo false)
            }
        }
    },
    "version": "2.0.0"
}
EOF
)

cat << EOF > "$OUTPUT_DIR/data.js"
// Auto-generated data for MWA Load Test Analyzer - Before/After Comparison
// Generated at: $(get_pst_timestamp)
window.loadTestData = {
    // Identity Test Suite Data
    identity: {
        before: $(cat "$OUTPUT_DIR/identity/before.json" 2>/dev/null || echo "null"),
        after: $(cat "$OUTPUT_DIR/identity/after.json" 2>/dev/null || echo "null"),
        comparison: $(cat "$OUTPUT_DIR/identity/comparison.json" 2>/dev/null || echo "null")
    },
    
    // Off-Funnel Test Suite Data
    "off-funnel": {
        before: $(cat "$OUTPUT_DIR/off-funnel/before.json" 2>/dev/null || echo "null"),
        after: $(cat "$OUTPUT_DIR/off-funnel/after.json" 2>/dev/null || echo "null"),
        comparison: $(cat "$OUTPUT_DIR/off-funnel/comparison.json" 2>/dev/null || echo "null")
    },
    
    // Upper-Funnel Test Suite Data
    "upper-funnel": {
        before: $(cat "$OUTPUT_DIR/upper-funnel/before.json" 2>/dev/null || echo "null"),
        after: $(cat "$OUTPUT_DIR/upper-funnel/after.json" 2>/dev/null || echo "null"),
        comparison: $(cat "$OUTPUT_DIR/upper-funnel/comparison.json" 2>/dev/null || echo "null")
    },
    
    // Metadata and Processing Information
    metadata: $METADATA,
    
    // Generation timestamp
    lastUpdated: "$(date -Iseconds)",
    generatedInPST: "$(get_pst_timestamp)",
    
    // Comprehensive Report Summary
    reportSummary: {
        identity: {
            name: "Identity Load Tests",
            description: "Authentication and user management performance tests",
            scenarios: $(echo '["perform", "perform-use1", "perform-usw2", "beta-use1", "beta-usw2", "prod-use1", "prod-usw2", "stage", "stage-origin", "shop", "shop-origin"]' | jq .)
        },
        offFunnel: {
            name: "Off-Funnel Load Tests",
            description: "Core customer journey performance tests covering product browsing, search, and checkout flows",
            scenarios: $(echo '["perform", "perform-use1", "perform-usw2", "beta-use1", "beta-usw2", "stage", "shop"]' | jq .)
        },
        upperFunnel: {
            name: "Upper-Funnel Load Tests", 
            description: "Early customer engagement tests covering homepage, category pages, and product discovery",
            scenarios: $(echo '["perform", "perform-use1", "perform-usw2", "beta-use1", "beta-usw2", "stage", "shop"]' | jq .)
        }
    },
    
    // Data Quality Assessment
    dataQuality: {
        identity: {
            beforeDataQuality: $(test -f "$OUTPUT_DIR/identity/before.json" && jq -r '.summary.data_quality.completeness_percentage // 0' "$OUTPUT_DIR/identity/before.json" || echo 0),
            afterDataQuality: $(test -f "$OUTPUT_DIR/identity/after.json" && jq -r '.summary.data_quality.completeness_percentage // 0' "$OUTPUT_DIR/identity/after.json" || echo 0)
        },
        offFunnel: {
            beforeDataQuality: $(test -f "$OUTPUT_DIR/off-funnel/before.json" && jq -r '.summary.data_quality.completeness_percentage // 0' "$OUTPUT_DIR/off-funnel/before.json" || echo 0),
            afterDataQuality: $(test -f "$OUTPUT_DIR/off-funnel/after.json" && jq -r '.summary.data_quality.completeness_percentage // 0' "$OUTPUT_DIR/off-funnel/after.json" || echo 0)
        },
        upperFunnel: {
            beforeDataQuality: $(test -f "$OUTPUT_DIR/upper-funnel/before.json" && jq -r '.summary.data_quality.completeness_percentage // 0' "$OUTPUT_DIR/upper-funnel/before.json" || echo 0),
            afterDataQuality: $(test -f "$OUTPUT_DIR/upper-funnel/after.json" && jq -r '.summary.data_quality.completeness_percentage // 0' "$OUTPUT_DIR/upper-funnel/after.json" || echo 0)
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

// Get comprehensive summary across all app shells
window.loadTestData.getAllAppShellSummary = function() {
    const summary = {
        identity: this.getAppShellSummary('identity'),
        offFunnel: this.getAppShellSummary('off-funnel'),
        upperFunnel: this.getAppShellSummary('upper-funnel'),
        overall: {
            totalScenarios: 0,
            completedScenarios: 0,
            avgResponseTime: 0,
            totalRequests: 0,
            overallErrorRate: 0
        }
    };
    
    // Calculate overall metrics
    let totalSuites = 0;
    let totalResponseTime = 0;
    let totalRequests = 0;
    let totalErrorRate = 0;
    
    ['identity', 'off-funnel', 'upper-funnel'].forEach(suite => {
        const data = summary[suite === 'off-funnel' ? 'offFunnel' : suite === 'upper-funnel' ? 'upperFunnel' : suite];
        if (data && data.beforeSummary && data.afterSummary) {
            summary.overall.totalScenarios += data.totalScenarios;
            summary.overall.completedScenarios += data.completedScenarios;
            totalResponseTime += (data.beforeSummary.avg_response_time + data.afterSummary.avg_response_time) / 2;
            totalRequests += data.beforeSummary.total_requests + data.afterSummary.total_requests;
            totalErrorRate += (data.beforeSummary.error_rate + data.afterSummary.error_rate) / 2;
            totalSuites++;
        }
    });
    
    if (totalSuites > 0) {
        summary.overall.avgResponseTime = totalResponseTime / totalSuites;
        summary.overall.totalRequests = totalRequests;
        summary.overall.overallErrorRate = totalErrorRate / totalSuites;
    }
    
    return summary;
};

window.loadTestData.getAppShellSummary = function(testSuite) {
    const before = this.getTestSuiteData(testSuite, 'before');
    const after = this.getTestSuiteData(testSuite, 'after');
    const comparison = this.getTestSuiteData(testSuite, 'comparison');
    
    if (!before && !after) return null;
    
    return {
        testSuite: testSuite,
        hasBeforeData: !!before,
        hasAfterData: !!after,
        hasComparison: !!comparison,
        totalScenarios: before ? before.scenario_count.expected : (after ? after.scenario_count.expected : 0),
        completedScenarios: {
            before: before ? before.scenario_count.processed : 0,
            after: after ? after.scenario_count.processed : 0
        },
        beforeSummary: before ? before.summary : null,
        afterSummary: after ? after.summary : null,
        dataQuality: {
            before: before ? before.summary.data_quality.completeness_percentage : 0,
            after: after ? after.summary.data_quality.completeness_percentage : 0
        },
        lastUpdated: {
            before: before ? before.real_data_timestamp : null,
            after: after ? after.real_data_timestamp : null
        }
    };
};

console.log('🚀 MWA Load Test Data loaded successfully!');
console.log('📊 Available test suites:', Object.keys(window.loadTestData).filter(k => typeof window.loadTestData[k] === 'object' && k !== 'metadata' && k !== 'reportSummary' && k !== 'dataQuality'));
console.log('📅 Data generated at:', window.loadTestData.generatedInPST);
console.log('📈 App Shell Summary available via: window.loadTestData.getAllAppShellSummary()');
EOF

echo "🚀 GitLab Pages data updated successfully!"
echo ""
echo "📊 COMPREHENSIVE REPORT SUMMARY"
echo "============================================"
echo "📅 Processing completed at: $(get_pst_timestamp)"
echo ""

# Summary for Identity
echo "🟣 IDENTITY TEST SUITE:"
if [[ -d "$OUTPUT_DIR/identity" ]]; then
    echo "   📁 Data Directory: $OUTPUT_DIR/identity/"
    
    if [[ -f "$OUTPUT_DIR/identity/before.json" ]]; then
        before_scenarios=$(jq -r '.scenario_count.processed // 0' "$OUTPUT_DIR/identity/before.json")
        before_expected=$(jq -r '.scenario_count.expected // 0' "$OUTPUT_DIR/identity/before.json")
        before_quality=$(jq -r '.summary.data_quality.completeness_percentage // 0' "$OUTPUT_DIR/identity/before.json")
        before_timestamp=$(jq -r '.real_data_timestamp // "Unknown"' "$OUTPUT_DIR/identity/before.json")
        echo "   ✅ Before Data: ${before_scenarios}/${before_expected} scenarios (${before_quality}% complete)"
        echo "      📅 Real Data Generated: $before_timestamp"
    else
        echo "   ❌ Before Data: Missing"
    fi
    
    if [[ -f "$OUTPUT_DIR/identity/after.json" ]]; then
        after_scenarios=$(jq -r '.scenario_count.processed // 0' "$OUTPUT_DIR/identity/after.json")
        after_expected=$(jq -r '.scenario_count.expected // 0' "$OUTPUT_DIR/identity/after.json")
        after_quality=$(jq -r '.summary.data_quality.completeness_percentage // 0' "$OUTPUT_DIR/identity/after.json")
        after_timestamp=$(jq -r '.real_data_timestamp // "Unknown"' "$OUTPUT_DIR/identity/after.json")
        echo "   ✅ After Data: ${after_scenarios}/${after_expected} scenarios (${after_quality}% complete)"
        echo "      📅 Real Data Generated: $after_timestamp"
    else
        echo "   ❌ After Data: Missing"
    fi
    
    if [[ -f "$OUTPUT_DIR/identity/comparison.json" ]]; then
        echo "   ✅ Comparison Analysis: Available"
    else
        echo "   ❌ Comparison Analysis: Missing"
    fi
else
    echo "   ❌ No Identity data found"
fi

echo ""

# Summary for Off-Funnel
echo "🔵 OFF-FUNNEL TEST SUITE:"
if [[ -d "$OUTPUT_DIR/off-funnel" ]]; then
    echo "   📁 Data Directory: $OUTPUT_DIR/off-funnel/"
    
    if [[ -f "$OUTPUT_DIR/off-funnel/before.json" ]]; then
        before_scenarios=$(jq -r '.scenario_count.processed // 0' "$OUTPUT_DIR/off-funnel/before.json")
        before_expected=$(jq -r '.scenario_count.expected // 0' "$OUTPUT_DIR/off-funnel/before.json")
        before_quality=$(jq -r '.summary.data_quality.completeness_percentage // 0' "$OUTPUT_DIR/off-funnel/before.json")
        before_timestamp=$(jq -r '.real_data_timestamp // "Unknown"' "$OUTPUT_DIR/off-funnel/before.json")
        echo "   ✅ Before Data: ${before_scenarios}/${before_expected} scenarios (${before_quality}% complete)"
        echo "      📅 Real Data Generated: $before_timestamp"
    else
        echo "   ❌ Before Data: Missing"
    fi
    
    if [[ -f "$OUTPUT_DIR/off-funnel/after.json" ]]; then
        after_scenarios=$(jq -r '.scenario_count.processed // 0' "$OUTPUT_DIR/off-funnel/after.json")
        after_expected=$(jq -r '.scenario_count.expected // 0' "$OUTPUT_DIR/off-funnel/after.json")
        after_quality=$(jq -r '.summary.data_quality.completeness_percentage // 0' "$OUTPUT_DIR/off-funnel/after.json")
        after_timestamp=$(jq -r '.real_data_timestamp // "Unknown"' "$OUTPUT_DIR/off-funnel/after.json")
        echo "   ✅ After Data: ${after_scenarios}/${after_expected} scenarios (${after_quality}% complete)"
        echo "      📅 Real Data Generated: $after_timestamp"
    else
        echo "   ❌ After Data: Missing"
    fi
    
    if [[ -f "$OUTPUT_DIR/off-funnel/comparison.json" ]]; then
        echo "   ✅ Comparison Analysis: Available"
    else
        echo "   ❌ Comparison Analysis: Missing"
    fi
else
    echo "   ❌ No Off-Funnel data found"
fi

echo ""

# Summary for Upper-Funnel
echo "🔴 UPPER-FUNNEL TEST SUITE:"
if [[ -d "$OUTPUT_DIR/upper-funnel" ]]; then
    echo "   📁 Data Directory: $OUTPUT_DIR/upper-funnel/"
    
    if [[ -f "$OUTPUT_DIR/upper-funnel/before.json" ]]; then
        before_scenarios=$(jq -r '.scenario_count.processed // 0' "$OUTPUT_DIR/upper-funnel/before.json")
        before_expected=$(jq -r '.scenario_count.expected // 0' "$OUTPUT_DIR/upper-funnel/before.json")
        before_quality=$(jq -r '.summary.data_quality.completeness_percentage // 0' "$OUTPUT_DIR/upper-funnel/before.json")
        before_timestamp=$(jq -r '.real_data_timestamp // "Unknown"' "$OUTPUT_DIR/upper-funnel/before.json")
        echo "   ✅ Before Data: ${before_scenarios}/${before_expected} scenarios (${before_quality}% complete)"
        echo "      📅 Real Data Generated: $before_timestamp"
    else
        echo "   ❌ Before Data: Missing"
    fi
    
    if [[ -f "$OUTPUT_DIR/upper-funnel/after.json" ]]; then
        after_scenarios=$(jq -r '.scenario_count.processed // 0' "$OUTPUT_DIR/upper-funnel/after.json")
        after_expected=$(jq -r '.scenario_count.expected // 0' "$OUTPUT_DIR/upper-funnel/after.json")
        after_quality=$(jq -r '.summary.data_quality.completeness_percentage // 0' "$OUTPUT_DIR/upper-funnel/after.json")
        after_timestamp=$(jq -r '.real_data_timestamp // "Unknown"' "$OUTPUT_DIR/upper-funnel/after.json")
        echo "   ✅ After Data: ${after_scenarios}/${after_expected} scenarios (${after_quality}% complete)"
        echo "      📅 Real Data Generated: $after_timestamp"
    else
        echo "   ❌ After Data: Missing"
    fi
    
    if [[ -f "$OUTPUT_DIR/upper-funnel/comparison.json" ]]; then
        echo "   ✅ Comparison Analysis: Available"
    else
        echo "   ❌ Comparison Analysis: Missing"
    fi
else
    echo "   ❌ No Upper-Funnel data found"
fi

echo ""
echo "📋 DETAILED SCENARIO BREAKDOWN:"
echo "============================================"

# List all expected scenarios by test suite
echo ""
echo "🟣 Identity Scenarios:"
IDENTITY_SCENARIOS=("perform" "perform-use1" "perform-usw2" "beta-use1" "beta-usw2" "prod-use1" "prod-usw2" "stage" "stage-origin" "shop" "shop-origin")
for scenario in "${IDENTITY_SCENARIOS[@]}"; do
    echo "   🎯 $scenario:"
    
    identity_before_file="$REPORT_DIR_IDENTITY/before/report-${scenario}-before.json"
    identity_after_file="$REPORT_DIR_IDENTITY/after/report-${scenario}-after.json"
    
    if [[ -f "$identity_before_file" ]]; then
        file_size=$(stat -f%z "$identity_before_file" 2>/dev/null | numfmt --to=iec)
        echo "     ✅ Before: $(basename "$identity_before_file") ($file_size)"
    else
        echo "     ❌ Before: Missing"
    fi
    
    if [[ -f "$identity_after_file" ]]; then
        file_size=$(stat -f%z "$identity_after_file" 2>/dev/null | numfmt --to=iec)
        echo "     ✅ After: $(basename "$identity_after_file") ($file_size)"
    else
        echo "     ❌ After: Missing"
    fi
done

echo ""
echo "🔵 Off-Funnel & 🔴 Upper-Funnel Scenarios:"
COMMON_SCENARIOS=("perform" "perform-use1" "perform-usw2" "beta-use1" "beta-usw2" "stage" "shop")
for scenario in "${COMMON_SCENARIOS[@]}"; do
    echo "   🎯 $scenario:"
    
    # Check Off-Funnel
    echo "     Off-Funnel:"
    off_before_file="$REPORT_DIR_OFF/before/report-${scenario}-before.json"
    off_after_file="$REPORT_DIR_OFF/after/report-${scenario}-after.json"
    
    if [[ -f "$off_before_file" ]]; then
        file_size=$(stat -f%z "$off_before_file" 2>/dev/null | numfmt --to=iec)
        echo "       ✅ Before: $(basename "$off_before_file") ($file_size)"
    else
        echo "       ❌ Before: Missing"
    fi
    
    if [[ -f "$off_after_file" ]]; then
        file_size=$(stat -f%z "$off_after_file" 2>/dev/null | numfmt --to=iec)
        echo "       ✅ After: $(basename "$off_after_file") ($file_size)"
    else
        echo "       ❌ After: Missing"
    fi
    
    # Check Upper-Funnel
    echo "     Upper-Funnel:"
    upper_before_file="$REPORT_DIR_UPPER/before/report-${scenario}-before.json"
    upper_after_file="$REPORT_DIR_UPPER/after/report-${scenario}-after.json"
    
    if [[ -f "$upper_before_file" ]]; then
        file_size=$(stat -f%z "$upper_before_file" 2>/dev/null | numfmt --to=iec)
        echo "       ✅ Before: $(basename "$upper_before_file") ($file_size)"
    else
        echo "       ❌ Before: Missing"
    fi
    
    if [[ -f "$upper_after_file" ]]; then
        file_size=$(stat -f%z "$upper_after_file" 2>/dev/null | numfmt --to=iec)
        echo "       ✅ After: $(basename "$upper_after_file") ($file_size)"
    else
        echo "       ❌ After: Missing"
    fi
done

echo ""
echo "📄 GENERATED FILES FOR DASHBOARD:"
echo "============================================"
echo "📊 Dashboard Data Files:"
if [[ -f "$OUTPUT_DIR/data.js" ]]; then
    file_size=$(stat -f%z "$OUTPUT_DIR/data.js" 2>/dev/null | numfmt --to=iec)
    echo "   ✅ $OUTPUT_DIR/data.js ($file_size)"
else
    echo "   ❌ $OUTPUT_DIR/data.js (Missing)"
fi

echo ""
echo "� Identity JSON Files:"
for file in "$OUTPUT_DIR/identity"/*.json; do
    if [[ -f "$file" ]]; then
        file_size=$(stat -f%z "$file" 2>/dev/null | numfmt --to=iec)
        echo "   ✅ $file ($file_size)"
    fi
done

echo ""
echo "�🔵 Off-Funnel JSON Files:"
for file in "$OUTPUT_DIR/off-funnel"/*.json; do
    if [[ -f "$file" ]]; then
        file_size=$(stat -f%z "$file" 2>/dev/null | numfmt --to=iec)
        echo "   ✅ $file ($file_size)"
    fi
done

echo ""
echo "🔴 Upper-Funnel JSON Files:"
for file in "$OUTPUT_DIR/upper-funnel"/*.json; do
    if [[ -f "$file" ]]; then
        file_size=$(stat -f%z "$file" 2>/dev/null | numfmt --to=iec)
        echo "   ✅ $file ($file_size)"
    fi
done

echo ""
echo "🌐 DASHBOARD ACCESS:"
echo "============================================"
echo "📈 Local Preview: file://$(pwd)/public/index.html"
echo "🚀 GitLab Pages: https://your-project.gitlab.io/"
echo ""
echo "✨ All reports and metrics are now available in the comprehensive dashboard!"
echo "🔄 App Shell Summary available via JavaScript: window.loadTestData.getAllAppShellSummary()"
echo "📊 Three test suites available: Identity (11 scenarios), Off-Funnel (7 scenarios), Upper-Funnel (7 scenarios)"
echo "🎯 Total scenarios across all app shells: 25"
