// MWA Load Test Analyzer JavaScript - Before/After Comparison
class LoadTestAnalyzer {
    constructor() {
        this.identityScenarios = [
            'perform',
            'perform-use1', 
            'perform-usw2',
            'beta-use1',
            'beta-usw2',
            'prod-use1',
            'prod-usw2',
            'stage',
            'stage-origin',
            'shop',
            'shop-origin'
        ];
        this.offFunnelScenarios = [
            'perform',
            'perform-use1', 
            'perform-usw2',
            'beta-use1',
            'beta-usw2',
            'stage',
            'shop'
        ];
        this.upperFunnelScenarios = [
            'perform',
            'perform-use1', 
            'perform-usw2',
            'beta-use1',
            'beta-usw2',
            'stage',
            'shop'
        ];
        this.currentTestSuite = 'off-funnel'; // 'identity', 'off-funnel' or 'upper-funnel'
        this.scenarios = this.offFunnelScenarios;
        this.beforeData = null;
        this.afterData = null;
        this.currentView = 'comparison';
        this.dataMode = 'real'; // 'real' or 'simulation'
        this.init();
    }

    async init() {
        this.animateLogo();
        await this.loadData();
        this.renderComparison();
        this.renderReportStatus();
        this.renderMetrics();
        this.renderCharts();
        this.renderScenarios();
        this.renderAnalysis();
        this.updateTimestamp();
    }

    animateLogo() {
        const logo = document.querySelector('.lululemon-logo');
        if (logo) {
            // Add subtle hover animation
            logo.addEventListener('mouseenter', () => {
                logo.style.transform = 'scale(1.1) rotate(5deg)';
                logo.style.transition = 'transform 0.3s ease';
            });
            
            logo.addEventListener('mouseleave', () => {
                logo.style.transform = 'scale(1) rotate(0deg)';
            });

            // Add loading pulse animation
            logo.style.animation = 'logoBreathing 3s ease-in-out infinite';
        }
    }

    async loadData() {
        try {
            // Show loading state with logo animation
            this.showLoadingState();

            if (this.dataMode === 'simulation') {
                // Always use mock data in simulation mode
                this.beforeData = await this.generateMockBeforeData();
                this.afterData = await this.generateMockAfterData();
                this.showSimulationWarning();
                return;
            }

            // Try to load real before/after data
            if (window.loadTestData) {
                if (window.loadTestData[this.currentTestSuite]) {
                    this.beforeData = window.loadTestData[this.currentTestSuite].before;
                    this.afterData = window.loadTestData[this.currentTestSuite].after;
                } else {
                    // Fallback to legacy structure
                    const testSuiteKey = this.currentTestSuite === 'off-funnel' ? 'efs' : 'efs-upper';
                    if (window.loadTestData[testSuiteKey]) {
                        this.beforeData = window.loadTestData[testSuiteKey].before;
                        this.afterData = window.loadTestData[testSuiteKey].after;
                    } else {
                        this.beforeData = window.loadTestData.before;
                        this.afterData = window.loadTestData.after;
                    }
                }
                this.hideSimulationWarning();
                return;
            }

            // Try to fetch from data endpoints
            try {
                const [beforeResponse, afterResponse] = await Promise.all([
                    fetch(`./data/${this.currentTestSuite}/before.json`),
                    fetch(`./data/${this.currentTestSuite}/after.json`)
                ]);

                if (beforeResponse.ok && afterResponse.ok) {
                    this.beforeData = await beforeResponse.json();
                    this.afterData = await afterResponse.json();
                    this.hideSimulationWarning();
                    return;
                }
            } catch (fetchError) {
                console.warn('Could not fetch real before/after data, falling back to simulation:', fetchError);
            }

            // Fallback to generated mock data for demo
            this.beforeData = await this.generateMockBeforeData();
            this.afterData = await this.generateMockAfterData();
            this.showSimulationWarning();
            
        } catch (error) {
            console.error('Error loading data:', error);
            this.showError('Failed to load performance comparison data');
        }
    }

    showLoadingState() {
        const metricsGrid = document.getElementById('metricsGrid');
        if (metricsGrid) {
            metricsGrid.innerHTML = `
                <div class="metric-card" style="grid-column: 1 / -1; text-align: center;">
                    <div style="display: flex; align-items: center; justify-content: center; gap: 16px; color: #d31334;">
                        <svg width="32" height="32" viewBox="0 0 100 100" style="animation: spin 2s linear infinite;">
                            <circle cx="50" cy="50" r="20" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="31.416" stroke-dashoffset="31.416">
                                <animate attributeName="stroke-dasharray" dur="2s" values="0 31.416;15.708 15.708;0 31.416" repeatCount="indefinite"/>
                                <animate attributeName="stroke-dashoffset" dur="2s" values="0;-15.708;-31.416" repeatCount="indefinite"/>
                            </circle>
                        </svg>
                        <span>Loading Lululemon performance data...</span>
                    </div>
                </div>
            `;
        }
    }

    async generateMockBeforeData() {
        const scenarios = {};
        
        for (const scenario of this.scenarios) {
            scenarios[scenario] = {
                http_req_duration: {
                    avg: Math.random() * 300 + 250,
                    min: Math.random() * 100 + 80,
                    max: Math.random() * 2000 + 1500,
                    p95: Math.random() * 800 + 600,
                    p99: Math.random() * 1200 + 900
                },
                http_reqs: {
                    count: Math.floor(Math.random() * 8000) + 6000,
                    rate: Math.random() * 80 + 60
                },
                http_req_failed: {
                    rate: Math.random() * 0.03 + 0.01
                },
                vus: {
                    max: Math.floor(Math.random() * 100) + 50
                },
                iteration_duration: {
                    avg: Math.random() * 600 + 400
                }
            };
        }

        return {
            timestamp: new Date(Date.now() - 86400000).toISOString(),
            real_data_timestamp: "Simulation Mode - Generated Data",
            test_suite: this.currentTestSuite === 'off-funnel' ? 'efs' : 'efs-upper',
            scenarios: scenarios,
            summary: {
                total_requests: Object.values(scenarios).reduce((sum, s) => sum + s.http_reqs.count, 0),
                avg_response_time: Object.values(scenarios).reduce((sum, s) => sum + s.http_req_duration.avg, 0) / this.scenarios.length,
                error_rate: Object.values(scenarios).reduce((sum, s) => sum + s.http_req_failed.rate, 0) / this.scenarios.length,
                total_throughput: Object.values(scenarios).reduce((sum, s) => sum + s.http_reqs.rate, 0)
            }
        };
    }

    async generateMockAfterData() {
        const beforeData = this.beforeData || await this.generateMockBeforeData();
        const scenarios = {};
        
        for (const scenario of this.scenarios) {
            const beforeScenario = beforeData.scenarios[scenario];
            scenarios[scenario] = {
                http_req_duration: {
                    avg: beforeScenario.http_req_duration.avg * (0.85 + Math.random() * 0.2),
                    min: beforeScenario.http_req_duration.min * (0.9 + Math.random() * 0.1),
                    max: beforeScenario.http_req_duration.max * (0.8 + Math.random() * 0.3),
                    p95: beforeScenario.http_req_duration.p95 * (0.82 + Math.random() * 0.18),
                    p99: beforeScenario.http_req_duration.p99 * (0.85 + Math.random() * 0.15)
                },
                http_reqs: {
                    count: Math.floor(beforeScenario.http_reqs.count * (1.1 + Math.random() * 0.2)),
                    rate: beforeScenario.http_reqs.rate * (1.15 + Math.random() * 0.15)
                },
                http_req_failed: {
                    rate: beforeScenario.http_req_failed.rate * (0.5 + Math.random() * 0.3)
                },
                vus: {
                    max: beforeScenario.vus.max
                },
                iteration_duration: {
                    avg: beforeScenario.iteration_duration.avg * (0.88 + Math.random() * 0.12)
                }
            };
        }

        return {
            timestamp: new Date().toISOString(),
            real_data_timestamp: "Simulation Mode - Generated Data",
            test_suite: this.currentTestSuite === 'off-funnel' ? 'efs' : 'efs-upper',
            scenarios: scenarios,
            summary: {
                total_requests: Object.values(scenarios).reduce((sum, s) => sum + s.http_reqs.count, 0),
                avg_response_time: Object.values(scenarios).reduce((sum, s) => sum + s.http_req_duration.avg, 0) / this.scenarios.length,
                error_rate: Object.values(scenarios).reduce((sum, s) => sum + s.http_req_failed.rate, 0) / this.scenarios.length,
                total_throughput: Object.values(scenarios).reduce((sum, s) => sum + s.http_reqs.rate, 0)
            }
        };
    }

    renderReportStatus() {
        this.renderOffFunnelStatus();
        this.renderUpperFunnelStatus();
        this.renderScenarioMatrix();
    }

    renderOffFunnelStatus() {
        const statusElement = document.getElementById('offFunnelStatus');
        const data = window.loadTestData?.efs;
        
        if (!data) {
            statusElement.innerHTML = `
                <div class="suite-missing">❌ No Off-Funnel data available</div>
                <div style="margin-top: 8px; color: #6b7280; font-size: 0.9em;">
                    Run Off-Funnel load tests to see data here
                </div>
            `;
            return;
        }

        const beforeAvailable = data.before !== null;
        const afterAvailable = data.after !== null;
        const comparisonAvailable = data.comparison !== null;
        
        let statusClass = 'suite-missing';
        let statusText = '❌ No data';
        let completionPercentage = 0;
        
        if (beforeAvailable && afterAvailable) {
            statusClass = 'suite-complete';
            statusText = '✅ Complete';
            completionPercentage = 100;
        } else if (beforeAvailable || afterAvailable) {
            statusClass = 'suite-incomplete';
            statusText = '⚠️ Partial';
            completionPercentage = 50;
        }

        const beforeScenarios = beforeAvailable && data.before.scenario_count ? 
            `${data.before.scenario_count.processed}/${data.before.scenario_count.expected}` : '0/6';
        const afterScenarios = afterAvailable && data.after.scenario_count ? 
            `${data.after.scenario_count.processed}/${data.after.scenario_count.expected}` : '0/6';
        
        const beforeQuality = beforeAvailable && data.before.summary?.data_quality?.completeness_percentage || 0;
        const afterQuality = afterAvailable && data.after.summary?.data_quality?.completeness_percentage || 0;
        
        const qualityClass = this.getQualityClass((beforeQuality + afterQuality) / 2);
        
        statusElement.innerHTML = `
            <div class="${statusClass}">${statusText}</div>
            <div style="margin: 12px 0;">
                <div style="display: flex; justify-content: space-between; font-size: 0.9em; margin-bottom: 4px;">
                    <span>Data Quality</span>
                    <span>${Math.round((beforeQuality + afterQuality) / 2)}%</span>
                </div>
                <div class="data-quality-bar">
                    <div class="data-quality-fill ${qualityClass}" style="width: ${(beforeQuality + afterQuality) / 2}%"></div>
                </div>
            </div>
            <div style="font-size: 0.9em; color: #b3b3b3;">
                <div>📊 Before: ${beforeAvailable ? '✅' : '❌'} ${beforeScenarios} scenarios</div>
                <div>📊 After: ${afterAvailable ? '✅' : '❌'} ${afterScenarios} scenarios</div>
                <div>📈 Analysis: ${comparisonAvailable ? '✅' : '❌'} Available</div>
            </div>
            ${beforeAvailable && data.before.real_data_timestamp ? `
                <div style="margin-top: 12px; padding-top: 8px; border-top: 1px solid #333; font-size: 0.8em; color: #6b7280;">
                    Last Before: ${data.before.real_data_timestamp}
                </div>
            ` : ''}
            ${afterAvailable && data.after.real_data_timestamp ? `
                <div style="padding-top: 4px; font-size: 0.8em; color: #6b7280;">
                    Last After: ${data.after.real_data_timestamp}
                </div>
            ` : ''}
        `;
    }

    renderUpperFunnelStatus() {
        const statusElement = document.getElementById('upperFunnelStatus');
        const data = window.loadTestData?.['efs-upper'];
        
        if (!data) {
            statusElement.innerHTML = `
                <div class="suite-missing">❌ No Upper-Funnel data available</div>
                <div style="margin-top: 8px; color: #6b7280; font-size: 0.9em;">
                    Run Upper-Funnel load tests to see data here
                </div>
            `;
            return;
        }

        const beforeAvailable = data.before !== null;
        const afterAvailable = data.after !== null;
        const comparisonAvailable = data.comparison !== null;
        
        let statusClass = 'suite-missing';
        let statusText = '❌ No data';
        let completionPercentage = 0;
        
        if (beforeAvailable && afterAvailable) {
            statusClass = 'suite-complete';
            statusText = '✅ Complete';
            completionPercentage = 100;
        } else if (beforeAvailable || afterAvailable) {
            statusClass = 'suite-incomplete';
            statusText = '⚠️ Partial';
            completionPercentage = 50;
        }

        const beforeScenarios = beforeAvailable && data.before.scenario_count ? 
            `${data.before.scenario_count.processed}/${data.before.scenario_count.expected}` : '0/6';
        const afterScenarios = afterAvailable && data.after.scenario_count ? 
            `${data.after.scenario_count.processed}/${data.after.scenario_count.expected}` : '0/6';
        
        const beforeQuality = beforeAvailable && data.before.summary?.data_quality?.completeness_percentage || 0;
        const afterQuality = afterAvailable && data.after.summary?.data_quality?.completeness_percentage || 0;
        
        const qualityClass = this.getQualityClass((beforeQuality + afterQuality) / 2);
        
        statusElement.innerHTML = `
            <div class="${statusClass}">${statusText}</div>
            <div style="margin: 12px 0;">
                <div style="display: flex; justify-content: space-between; font-size: 0.9em; margin-bottom: 4px;">
                    <span>Data Quality</span>
                    <span>${Math.round((beforeQuality + afterQuality) / 2)}%</span>
                </div>
                <div class="data-quality-bar">
                    <div class="data-quality-fill ${qualityClass}" style="width: ${(beforeQuality + afterQuality) / 2}%"></div>
                </div>
            </div>
            <div style="font-size: 0.9em; color: #b3b3b3;">
                <div>📊 Before: ${beforeAvailable ? '✅' : '❌'} ${beforeScenarios} scenarios</div>
                <div>📊 After: ${afterAvailable ? '✅' : '❌'} ${afterScenarios} scenarios</div>
                <div>📈 Analysis: ${comparisonAvailable ? '✅' : '❌'} Available</div>
            </div>
            ${beforeAvailable && data.before.real_data_timestamp ? `
                <div style="margin-top: 12px; padding-top: 8px; border-top: 1px solid #333; font-size: 0.8em; color: #6b7280;">
                    Last Before: ${data.before.real_data_timestamp}
                </div>
            ` : ''}
            ${afterAvailable && data.after.real_data_timestamp ? `
                <div style="padding-top: 4px; font-size: 0.8em; color: #6b7280;">
                    Last After: ${data.after.real_data_timestamp}
                </div>
            ` : ''}
        `;
    }

    renderScenarioMatrix() {
        const matrixElement = document.getElementById('scenarioMatrix');
        const scenarios = ['perform', 'perform-use1', 'perform-usw2', 'beta-use1', 'beta-usw2', 'stage'];
        
        const offFunnelData = window.loadTestData?.efs;
        const upperFunnelData = window.loadTestData?.['efs-upper'];
        
        let tableHTML = `
            <table class="scenario-matrix-table">
                <thead>
                    <tr>
                        <th>Scenario</th>
                        <th colspan="2">Off-Funnel</th>
                        <th colspan="2">Upper-Funnel</th>
                    </tr>
                    <tr>
                        <th></th>
                        <th>Before</th>
                        <th>After</th>
                        <th>Before</th>
                        <th>After</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        scenarios.forEach(scenario => {
            const offBefore = offFunnelData?.before?.scenarios?.[scenario] ? '✅' : '❌';
            const offAfter = offFunnelData?.after?.scenarios?.[scenario] ? '✅' : '❌';
            const upperBefore = upperFunnelData?.before?.scenarios?.[scenario] ? '✅' : '❌';
            const upperAfter = upperFunnelData?.after?.scenarios?.[scenario] ? '✅' : '❌';
            
            const offBeforeClass = offFunnelData?.before?.scenarios?.[scenario] ? 'report-available' : 'report-missing';
            const offAfterClass = offFunnelData?.after?.scenarios?.[scenario] ? 'report-available' : 'report-missing';
            const upperBeforeClass = upperFunnelData?.before?.scenarios?.[scenario] ? 'report-available' : 'report-missing';
            const upperAfterClass = upperFunnelData?.after?.scenarios?.[scenario] ? 'report-available' : 'report-missing';
            
            tableHTML += `
                <tr>
                    <td style="text-align: left; font-weight: 600;">${scenario.replace(/-/g, ' ').toUpperCase()}</td>
                    <td class="${offBeforeClass}">${offBefore}</td>
                    <td class="${offAfterClass}">${offAfter}</td>
                    <td class="${upperBeforeClass}">${upperBefore}</td>
                    <td class="${upperAfterClass}">${upperAfter}</td>
                </tr>
            `;
        });
        
        tableHTML += `
                </tbody>
            </table>
        `;
        
        // Add summary stats
        const totalExpected = scenarios.length * 4; // 6 scenarios × 4 reports each
        let totalAvailable = 0;
        
        scenarios.forEach(scenario => {
            if (offFunnelData?.before?.scenarios?.[scenario]) totalAvailable++;
            if (offFunnelData?.after?.scenarios?.[scenario]) totalAvailable++;
            if (upperFunnelData?.before?.scenarios?.[scenario]) totalAvailable++;
            if (upperFunnelData?.after?.scenarios?.[scenario]) totalAvailable++;
        });
        
        const completionPercentage = Math.round((totalAvailable / totalExpected) * 100);
        const qualityClass = this.getQualityClass(completionPercentage);
        
        tableHTML += `
            <div style="margin-top: 16px; padding: 12px; background: rgba(0,0,0,0.3); border-radius: 8px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span><strong>Overall Collection Status:</strong></span>
                    <span><strong>${totalAvailable}/${totalExpected} reports (${completionPercentage}%)</strong></span>
                </div>
                <div class="data-quality-bar" style="margin-top: 8px;">
                    <div class="data-quality-fill ${qualityClass}" style="width: ${completionPercentage}%"></div>
                </div>
            </div>
        `;
        
        matrixElement.innerHTML = tableHTML;
    }

    getQualityClass(percentage) {
        if (percentage >= 90) return 'quality-excellent';
        if (percentage >= 70) return 'quality-good';
        if (percentage >= 40) return 'quality-fair';
        return 'quality-poor';
    }

    renderComparison() {
        if (!this.beforeData || !this.afterData) return;

        const beforeMetrics = document.getElementById('beforeMetrics');
        const afterMetrics = document.getElementById('afterMetrics');

        const beforeSummary = this.beforeData.summary;
        const afterSummary = this.afterData.summary;

        const beforeTimestamp = this.beforeData.real_data_timestamp || 'No real data';
        const afterTimestamp = this.afterData.real_data_timestamp || 'No real data';

        beforeMetrics.innerHTML = `
            <div style="margin: 16px 0;"><strong>Avg Response Time:</strong> ${beforeSummary.avg_response_time.toFixed(0)}ms</div>
            <div style="margin: 16px 0;"><strong>Throughput:</strong> ${beforeSummary.total_throughput.toFixed(1)} req/s</div>
            <div style="margin: 16px 0;"><strong>Error Rate:</strong> ${(beforeSummary.error_rate * 100).toFixed(2)}%</div>
            <div style="margin: 16px 0;"><strong>Total Requests:</strong> ${beforeSummary.total_requests.toLocaleString()}</div>
            <div style="margin: 16px 0; padding-top: 12px; border-top: 1px solid #333; font-size: 0.9em; color: #b3b3b3;">
                <strong>📅 Real Data Generated:</strong><br>${beforeTimestamp}
            </div>
        `;

        afterMetrics.innerHTML = `
            <div style="margin: 16px 0;"><strong>Avg Response Time:</strong> ${afterSummary.avg_response_time.toFixed(0)}ms</div>
            <div style="margin: 16px 0;"><strong>Throughput:</strong> ${afterSummary.total_throughput.toFixed(1)} req/s</div>
            <div style="margin: 16px 0;"><strong>Error Rate:</strong> ${(afterSummary.error_rate * 100).toFixed(2)}%</div>
            <div style="margin: 16px 0;"><strong>Total Requests:</strong> ${afterSummary.total_requests.toLocaleString()}</div>
            <div style="margin: 16px 0; padding-top: 12px; border-top: 1px solid #333; font-size: 0.9em; color: #b3b3b3;">
                <strong>📅 Real Data Generated:</strong><br>${afterTimestamp}
            </div>
        `;
    }

    renderAnalysis() {
        if (!this.beforeData || !this.afterData) return;

        const analysisPanel = document.getElementById('performanceInsights');
        const insights = this.generatePerformanceInsights();

        analysisPanel.innerHTML = `
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px; color: #d31334;">
                <svg width="24" height="24" viewBox="0 0 100 100" style="color: #d31334;">
                    <circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" stroke-width="6"/>
                    <path d="M35 50 L45 60 L65 40" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
                </svg>
                <strong>Lululemon Performance Analysis</strong>
            </div>
            ${insights.map(insight => `
                <div class="insight-item">
                    <strong>${insight.category}:</strong> ${insight.message}
                </div>
            `).join('')}
        `;
    }

    generatePerformanceInsights() {
        const before = this.beforeData.summary;
        const after = this.afterData.summary;
        
        const insights = [];

        // Response Time Analysis
        const responseTimeChange = this.calculatePercentageChange(after.avg_response_time, before.avg_response_time);
        if (Math.abs(responseTimeChange) > 5) {
            const direction = responseTimeChange < 0 ? 'improved' : 'degraded';
            const magnitude = Math.abs(responseTimeChange);
            let assessment = '';
            
            if (magnitude > 20) assessment = 'significantly';
            else if (magnitude > 10) assessment = 'notably';
            else assessment = 'moderately';

            insights.push({
                category: 'Response Time',
                message: `Performance ${direction} ${assessment} by ${magnitude.toFixed(1)}%. ${responseTimeChange < 0 ? 'This indicates successful optimization efforts across the Lululemon platform.' : 'This requires investigation into potential causes affecting customer experience.'}`
            });
        }

        // Throughput Analysis
        const throughputChange = this.calculatePercentageChange(after.total_throughput, before.total_throughput);
        if (Math.abs(throughputChange) > 5) {
            const direction = throughputChange > 0 ? 'increased' : 'decreased';
            insights.push({
                category: 'Throughput',
                message: `System throughput ${direction} by ${Math.abs(throughputChange).toFixed(1)}%. ${throughputChange > 0 ? 'Improved capacity to handle customer traffic during peak shopping periods.' : 'Reduced capacity may impact customer experience during high-traffic events.'}`
            });
        }

        // Error Rate Analysis
        const errorRateChange = this.calculatePercentageChange(after.error_rate, before.error_rate);
        if (Math.abs(errorRateChange) > 10) {
            const direction = errorRateChange < 0 ? 'decreased' : 'increased';
            insights.push({
                category: 'Reliability',
                message: `Error rates ${direction} by ${Math.abs(errorRateChange).toFixed(1)}%. ${errorRateChange < 0 ? 'Enhanced system stability improves customer shopping experience.' : 'Increased errors may affect checkout completion and customer satisfaction.'}`
            });
        }

        // Overall Assessment
        const overallScore = this.calculateOverallPerformanceScore();
        insights.push({
            category: 'Lululemon Impact Assessment',
            message: this.getOverallAssessment(overallScore)
        });

        return insights;
    }

    calculateOverallPerformanceScore() {
        const before = this.beforeData.summary;
        const after = this.afterData.summary;

        const responseTimeScore = after.avg_response_time < before.avg_response_time ? 1 : -1;
        const throughputScore = after.total_throughput > before.total_throughput ? 1 : -1;
        const errorRateScore = after.error_rate < before.error_rate ? 1 : -1;

        return responseTimeScore + throughputScore + errorRateScore;
    }

    getOverallAssessment(score) {
        if (score >= 2) {
            return "Excellent performance improvements across multiple metrics. The deployment significantly enhances the Lululemon shopping experience and should positively impact customer engagement and conversion rates.";
        } else if (score === 1) {
            return "Generally positive performance changes with mixed results. The overall trajectory is favorable for Lululemon's customer experience, with room for targeted optimizations.";
        } else if (score === 0) {
            return "Balanced performance changes with trade-offs between different metrics. Consider monitoring customer behavior patterns to ensure no negative impact on shopping experience.";
        } else if (score === -1) {
            return "Some performance concerns detected. Recommend investigating specific areas that may affect customer satisfaction and conversion rates on the Lululemon platform.";
        } else {
            return "Significant performance degradation detected across multiple metrics. Immediate investigation and potential rollback recommended to protect customer experience.";
        }
    }

    calculatePercentageChange(current, baseline) {
        if (!baseline || baseline === 0) return 0;
        return ((current - baseline) / baseline) * 100;
    }

    getChangeClass(percentage, isInverted = false) {
        if (Math.abs(percentage) < 2) return 'neutral';
        
        const isPositive = percentage > 0;
        if (isInverted) {
            return isPositive ? 'degradation' : 'improvement';
        } else {
            return isPositive ? 'improvement' : 'degradation';
        }
    }

    formatPercentage(percentage) {
        const sign = percentage > 0 ? '+' : '';
        return `${sign}${percentage.toFixed(1)}%`;
    }

    renderMetrics() {
        const metricsGrid = document.getElementById('metricsGrid');
        
        if (!this.beforeData || !this.afterData) {
            metricsGrid.innerHTML = '<div class="metric-card">Loading Lululemon performance metrics...</div>';
            return;
        }

        const before = this.beforeData.summary;
        const after = this.afterData.summary;

        const metrics = [
            {
                title: '⚡ Latency/Duration',
                subtitle: 'Response Time (ms)',
                before: before.avg_response_time.toFixed(0),
                after: after.avg_response_time.toFixed(0),
                unit: 'ms',
                change: this.calculatePercentageChange(after.avg_response_time, before.avg_response_time),
                inverted: true
            },
            {
                title: '🚀 Request Throughput',
                subtitle: 'Requests per second',
                before: before.total_throughput.toFixed(1),
                after: after.total_throughput.toFixed(1),
                unit: 'req/s',
                change: this.calculatePercentageChange(after.total_throughput, before.total_throughput),
                inverted: false
            },
            {
                title: '🎯 Error Rate',
                subtitle: 'Failure percentage',
                before: (before.error_rate * 100).toFixed(2),
                after: (after.error_rate * 100).toFixed(2),
                unit: '%',
                change: this.calculatePercentageChange(after.error_rate, before.error_rate),
                inverted: true
            },
            {
                title: '📊 Request Volume',
                subtitle: 'Total requests processed',
                before: before.total_requests.toLocaleString(),
                after: after.total_requests.toLocaleString(),
                unit: '',
                change: this.calculatePercentageChange(after.total_requests, before.total_requests),
                inverted: false
            }
        ];

        metricsGrid.innerHTML = metrics.map(metric => `
            <div class="metric-card">
                <div class="metric-header">
                    <div class="metric-title">${metric.title}</div>
                    <div class="metric-subtitle">${metric.subtitle || ''}</div>
                </div>
                <div class="metric-comparison">
                    <div class="metric-value-group">
                        <div class="metric-label">BEFORE</div>
                        <div class="metric-value">${metric.before}</div>
                        <div class="metric-unit">${metric.unit}</div>
                    </div>
                    <div class="metric-arrow">→</div>
                    <div class="metric-value-group after">
                        <div class="metric-label">AFTER</div>
                        <div class="metric-value" style="color: ${this.getMetricColor(metric.change, metric.inverted)}">${metric.after}</div>
                        <div class="metric-unit">${metric.unit}</div>
                    </div>
                </div>
                <div class="metric-change ${this.getChangeClass(metric.change, metric.inverted)}">
                    ${this.formatPercentage(metric.change)}
                </div>
            </div>
        `).join('');
    }

    getMetricColor(change, inverted) {
        const isGood = inverted ? change < 0 : change > 0;
        if (Math.abs(change) < 2) return '#ffffff';
        return isGood ? '#22c55e' : '#ef4444';
    }

    renderCharts() {
        this.renderResponseTimeChart();
        this.renderThroughputChart();
    }

    renderResponseTimeChart() {
        const ctx = document.getElementById('responseTimeChart');
        if (!ctx || !this.beforeData || !this.afterData) return;

        const scenarios = this.scenarios;
        const beforeData = scenarios.map(s => this.beforeData.scenarios[s].http_req_duration.avg);
        const afterData = scenarios.map(s => this.afterData.scenarios[s].http_req_duration.avg);

        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: scenarios.map(s => s.replace(/-/g, ' ').toUpperCase()),
                datasets: [
                    {
                        label: '⏱️ Before Deployment',
                        data: beforeData,
                        backgroundColor: 'rgba(107, 114, 128, 0.8)',
                        borderColor: 'rgba(107, 114, 128, 1)',
                        borderWidth: 2,
                        borderRadius: 6,
                        borderSkipped: false,
                    },
                    {
                        label: '🚀 After Deployment',
                        data: afterData,
                        backgroundColor: 'rgba(211, 19, 52, 0.8)',
                        borderColor: 'rgba(211, 19, 52, 1)',
                        borderWidth: 2,
                        borderRadius: 6,
                        borderSkipped: false,
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            color: '#ffffff',
                            font: {
                                family: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                                size: 13,
                                weight: '500'
                            },
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(20, 20, 20, 0.95)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: '#d31334',
                        borderWidth: 1,
                        cornerRadius: 8,
                        titleFont: {
                            family: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                            size: 14,
                            weight: '600'
                        },
                        bodyFont: {
                            family: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                            size: 12
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)',
                            borderColor: 'rgba(255, 255, 255, 0.3)'
                        },
                        ticks: {
                            color: '#cccccc',
                            font: {
                                family: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                                size: 11
                            },
                            maxRotation: 45
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)',
                            borderColor: 'rgba(255, 255, 255, 0.3)'
                        },
                        ticks: {
                            color: '#cccccc',
                            font: {
                                family: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                                size: 11
                            },
                            callback: function(value) {
                                return value.toFixed(0) + 'ms';
                            }
                        }
                    }
                }
            }
        });
    }

    renderThroughputChart() {
        const ctx = document.getElementById('throughputChart');
        if (!ctx || !this.beforeData || !this.afterData) return;

        const scenarios = this.scenarios;
        const beforeData = scenarios.map(s => this.beforeData.scenarios[s].http_reqs.rate);
        const afterData = scenarios.map(s => this.afterData.scenarios[s].http_reqs.rate);

        new Chart(ctx, {
            type: 'line',
            data: {
                labels: scenarios.map(s => s.replace(/-/g, ' ').toUpperCase()),
                datasets: [
                    {
                        label: '📊 Before Deployment',
                        data: beforeData,
                        borderColor: 'rgba(107, 114, 128, 1)',
                        backgroundColor: 'rgba(107, 114, 128, 0.1)',
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: 'rgba(107, 114, 128, 1)',
                        pointBorderColor: '#ffffff',
                        pointBorderWidth: 2,
                        pointRadius: 6,
                        pointHoverRadius: 8
                    },
                    {
                        label: '🚀 After Deployment',
                        data: afterData,
                        borderColor: 'rgba(211, 19, 52, 1)',
                        backgroundColor: 'rgba(211, 19, 52, 0.1)',
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: 'rgba(211, 19, 52, 1)',
                        pointBorderColor: '#ffffff',
                        pointBorderWidth: 2,
                        pointRadius: 6,
                        pointHoverRadius: 8
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            color: '#ffffff',
                            font: {
                                family: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                                size: 13,
                                weight: '500'
                            },
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(20, 20, 20, 0.95)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: '#d31334',
                        borderWidth: 1,
                        cornerRadius: 8,
                        titleFont: {
                            family: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                            size: 14,
                            weight: '600'
                        },
                        bodyFont: {
                            family: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                            size: 12
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)',
                            borderColor: 'rgba(255, 255, 255, 0.3)'
                        },
                        ticks: {
                            color: '#cccccc',
                            font: {
                                family: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                                size: 11
                            },
                            maxRotation: 45
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)',
                            borderColor: 'rgba(255, 255, 255, 0.3)'
                        },
                        ticks: {
                            color: '#cccccc',
                            font: {
                                family: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                                size: 11
                            },
                            callback: function(value) {
                                return value.toFixed(1) + ' req/s';
                            }
                        }
                    }
                }
            }
        });
    }

    renderScenarios() {
        const scenariosList = document.getElementById('scenariosList');
        
        if (!this.beforeData || !this.afterData) {
            scenariosList.innerHTML = 'Loading Lululemon scenario comparison...';
            return;
        }

        const scenariosHTML = this.scenarios.map(scenario => {
            const before = this.beforeData.scenarios[scenario];
            const after = this.afterData.scenarios[scenario];
            
            const responseChange = this.calculatePercentageChange(
                after.http_req_duration.avg, 
                before.http_req_duration.avg
            );
            
            const throughputChange = this.calculatePercentageChange(
                after.http_reqs.rate, 
                before.http_reqs.rate
            );

            const afterErrorRate = after.http_req_failed.rate * 100;
            const statusClass = afterErrorRate > 5 ? 'status-error' : afterErrorRate > 1 ? 'status-warning' : 'status-success';

            return `
                <div class="scenario-item">
                    <div class="scenario-name">
                        <span class="status-indicator ${statusClass}"></span>
                        ${scenario.replace(/-/g, ' ').toUpperCase()}
                    </div>
                    <div class="scenario-metrics">
                        <div>
                            <strong>Response:</strong> ${before.http_req_duration.avg.toFixed(0)}ms → ${after.http_req_duration.avg.toFixed(0)}ms
                            <span class="metric-change ${this.getChangeClass(responseChange, true)}">
                                ${this.formatPercentage(responseChange)}
                            </span>
                        </div>
                        <div>
                            <strong>Throughput:</strong> ${before.http_reqs.rate.toFixed(1)} → ${after.http_reqs.rate.toFixed(1)} req/s
                            <span class="metric-change ${this.getChangeClass(throughputChange, false)}">
                                ${this.formatPercentage(throughputChange)}
                            </span>
                        </div>
                        <div>
                            <strong>Errors:</strong> ${afterErrorRate.toFixed(2)}%
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        scenariosList.innerHTML = scenariosHTML;
    }

    updateTimestamp() {
        const timestampEl = document.getElementById('lastUpdated');
        const now = new Date();
        
        // Show both processing time and real data timestamps
        let timestampText = `Last updated: ${now.toLocaleString()} - Lululemon Load Test Analysis`;
        
        if (this.beforeData && this.afterData) {
            const beforeRealTime = this.beforeData.real_data_timestamp || 'No real data';
            const afterRealTime = this.afterData.real_data_timestamp || 'No real data';
            
            timestampText += `\n📊 Real Data Generated: Before: ${beforeRealTime} | After: ${afterRealTime}`;
        }
        
        timestampEl.innerHTML = timestampText.replace('\n', '<br>');
    }

    showError(message) {
        const metricsGrid = document.getElementById('metricsGrid');
        metricsGrid.innerHTML = `
            <div class="metric-card" style="grid-column: 1 / -1; text-align: center; color: #ef4444;">
                <h3>⚠️ Error</h3>
                <p>${message}</p>
                <p style="margin-top: 12px; color: #6b7280;">Please check the Lululemon analytics system connection</p>
            </div>
        `;
    }

    showSimulationWarning() {
        const header = document.querySelector('.header');
        let existingWarning = document.querySelector('.simulation-warning');
        
        if (!existingWarning) {
            const warning = document.createElement('div');
            warning.className = 'simulation-warning';
            warning.innerHTML = `
                🎯 <strong>SIMULATION MODE ACTIVE</strong> - Using generated mock data for demonstration purposes. 
                Switch to "Real Pipeline Data" to view actual test results.
            `;
            header.appendChild(warning);
        }
    }

    hideSimulationWarning() {
        const warning = document.querySelector('.simulation-warning');
        if (warning) {
            warning.remove();
        }
    }

    switchDataMode(mode) {
        this.dataMode = mode;
        
        // Update button states
        const realBtn = document.getElementById('realDataBtn');
        const simulationBtn = document.getElementById('simulationBtn');
        const modeText = document.getElementById('modeText');
        const modeIndicator = document.querySelector('.mode-indicator .status-indicator');
        
        if (mode === 'real') {
            realBtn.classList.add('active');
            realBtn.classList.remove('btn-secondary');
            simulationBtn.classList.remove('active');
            simulationBtn.classList.add('btn-secondary');
            modeText.textContent = 'Real Data Mode';
            modeIndicator.className = 'status-indicator status-success';
        } else {
            simulationBtn.classList.add('active');
            simulationBtn.classList.remove('btn-secondary');
            realBtn.classList.remove('active');
            realBtn.classList.add('btn-secondary');
            modeText.textContent = 'Simulation Mode';
            modeIndicator.className = 'status-indicator status-warning';
        }
        
        // Reload data with new mode
        this.init();
    }

    switchTestSuite() {
        // Cycle through the three test suites: identity -> off-funnel -> upper-funnel -> identity
        if (this.currentTestSuite === 'identity') {
            this.currentTestSuite = 'off-funnel';
            this.scenarios = this.offFunnelScenarios;
        } else if (this.currentTestSuite === 'off-funnel') {
            this.currentTestSuite = 'upper-funnel';
            this.scenarios = this.upperFunnelScenarios;
        } else {
            this.currentTestSuite = 'identity';
            this.scenarios = this.identityScenarios;
        }
        
        // Update title
        const title = document.getElementById('scenariosTitle');
        const headerTitle = document.querySelector('.header p');
        
        if (this.currentTestSuite === 'identity') {
            title.textContent = '� Identity Scenarios Detailed Analysis';
            headerTitle.textContent = 'Identity App Shell Performance Comparison & Analysis';
        } else if (this.currentTestSuite === 'off-funnel') {
            title.textContent = '� Off-Funnel Scenarios Detailed Analysis';
            headerTitle.textContent = 'Off-Funnel App Shell Performance Comparison & Analysis';
        } else {
            title.textContent = '🏠 Upper-Funnel Scenarios Detailed Analysis';
            headerTitle.textContent = 'Upper-Funnel App Shell Performance Comparison & Analysis';
        }
        
        // Update the button text to show current and next
        const button = document.querySelector('button[onclick="toggleTestSuite()"]');
        if (button) {
            if (this.currentTestSuite === 'identity') {
                button.innerHTML = '🔀 Identity → Off-Funnel';
            } else if (this.currentTestSuite === 'off-funnel') {
                button.innerHTML = '🔀 Off-Funnel → Upper-Funnel';
            } else {
                button.innerHTML = '🔀 Upper-Funnel → Identity';
            }
        }
        
        // Reload data for new test suite
        this.init();
    }

    // Get comprehensive app shell summary
    getAppShellSummary() {
        if (window.loadTestData && window.loadTestData.getAllAppShellSummary) {
            return window.loadTestData.getAllAppShellSummary();
        }
        
        // Fallback summary
        return {
            identity: this.getTestSuiteSummary('identity'),
            offFunnel: this.getTestSuiteSummary('off-funnel'),
            upperFunnel: this.getTestSuiteSummary('upper-funnel'),
            overall: {
                totalScenarios: this.identityScenarios.length + this.offFunnelScenarios.length + this.upperFunnelScenarios.length,
                completedScenarios: 0,
                avgResponseTime: 0,
                totalRequests: 0,
                overallErrorRate: 0
            }
        };
    }

    getTestSuiteSummary(testSuite) {
        if (!window.loadTestData || !window.loadTestData[testSuite]) return null;
        
        const before = window.loadTestData[testSuite].before;
        const after = window.loadTestData[testSuite].after;
        
        return {
            testSuite: testSuite,
            hasBeforeData: !!before,
            hasAfterData: !!after,
            totalScenarios: before ? before.scenario_count.expected : (after ? after.scenario_count.expected : 0),
            completedScenarios: {
                before: before ? before.scenario_count.processed : 0,
                after: after ? after.scenario_count.processed : 0
            },
            beforeSummary: before ? before.summary : null,
            afterSummary: after ? after.summary : null
        };
    }
}

// Global functions for buttons
async function loadLatestData() {
    if (window.analyzer) {
        await window.analyzer.init();
    }
}

function toggleView() {
    console.log('Lululemon view toggle functionality can be implemented here');
}

function switchToRealData() {
    if (window.analyzer) {
        window.analyzer.switchDataMode('real');
    }
}

function switchToSimulation() {
    if (window.analyzer) {
        window.analyzer.switchDataMode('simulation');
    }
}

function toggleTestSuite() {
    if (window.analyzer) {
        window.analyzer.switchTestSuite();
    }
}

function downloadReport() {
    const report = {
        timestamp: new Date().toISOString(),
        summary: 'Lululemon MWA Load Test Before/After Analysis Report',
        brand: 'Lululemon',
        scenarios: window.analyzer?.scenarios || [],
        data: {
            before: window.analyzer?.beforeData,
            after: window.analyzer?.afterData
        },
        analysis: 'Comprehensive Lululemon performance comparison analysis with customer experience impact assessment'
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lululemon-load-test-comparison-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

// Initialize the analyzer when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.analyzer = new LoadTestAnalyzer();
});

// Auto-refresh every 5 minutes
setInterval(loadLatestData, 5 * 60 * 1000);
