#!/bin/bash

# Record start time
start_time=$(date +%s)
echo "🟢 Test execution started at: $(date -r $start_time)"

# Run all tests in parallel
# pnpm artillery run artillery-tests/scenarios/Kiwi-Test/inventory-details.yaml -o artillery-tests/reports/report-inventory.json
# pnpm artillery run artillery-tests/scenarios/Kiwi-Test/product-reviews.yaml -o artillery-tests/reports/report-reviews.json
pnpm artillery run artillery-tests/scenarios/kiwi/pdp-data.yaml -o artillery-tests/reports/report-pdp.json

# Wait for all background processes to finish
wait

# Record end time
end_time=$(date +%s)
echo "🔴 Test execution ended at: $(date -r $end_time)"

# Calculate total time in seconds
total_time=$((end_time - start_time))
formatted_time=$(printf '%02d:%02d:%02d\n' $((total_time/3600)) $(((total_time%3600)/60)) $((total_time%60)))

echo "✅ All tests completed. Reports generated."
echo "🕒 Total execution time: $formatted_time"