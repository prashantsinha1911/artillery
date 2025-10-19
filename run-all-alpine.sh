# Set the base directory for Alpine tests
TEST_DIR="artillery-tests/scenarios/Alpine-Test"
REPORT_DIR="artillery-tests/reports/alpine"
mkdir -p "$REPORT_DIR"

# List of YAML files to run
FILES=(
  "origin-apse1-en-us.yaml"
  "origin-euw2-en-us.yaml"
  "origin-use1-en-us.yaml"
  "origin-usw2-en-us.yaml"
  "origin-apse1-en-ca.yaml"
  "origin-euw2-en-ca.yaml"
  "origin-use1-en-ca.yaml"
  "origin-usw2-en-ca.yaml"
)

# Loop through each file and run it using Artillery
for FILE in "${FILES[@]}"; do
  FILE_PATH="$TEST_DIR/$FILE"
  BASE_NAME="${FILE%%.*}"  # Get filename without extension

  if [[ -f "$FILE_PATH" ]]; then
    echo "🚀 Running test: $FILE"
    
    JSON_REPORT="$REPORT_DIR/report-${BASE_NAME}.json"

    pnpm artillery run "$FILE_PATH" -o "$JSON_REPORT"
    # artillery report --output "$JSON_REPORT"

    echo "📄 Reports generated for $FILE: $JSON_REPORT"
    echo ""
  else
    echo "❌ File not found: $FILE_PATH"
  fi
done

echo "✅ All Alpine tests completed. Reports are available in: $REPORT_DIR"
