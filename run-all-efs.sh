# Set the base directory for EFS tests
TEST_DIR="artillery-tests/scenarios/EFS-off-funnel"
REPORT_DIR="artillery-tests/reports/efs"
mkdir -p "$REPORT_DIR"

# List of YAML files to run
FILES=(
  # "perform-usw2.yaml"
  # "perform-use1.yaml"
  # "beta-use1-en-us.yaml"
  # "beta-usw2-en-us.yaml"
  # "stage.yaml"
  "perform.yaml"
)

# Loop through each file and run it using Artillery
for FILE in "${FILES[@]}"; do
  FILE_PATH="$TEST_DIR/$FILE"
  BASE_NAME="${FILE%%.*}"  # Get filename without extension

  if [[ -f "$FILE_PATH" ]]; then
    echo "🚀 Running test: $FILE"
    
    JSON_REPORT="$REPORT_DIR/report-${BASE_NAME}.json"

    pnpm artillery run "$FILE_PATH" -o "$JSON_REPORT"
    pnpm artillery report "$JSON_REPORT"

    echo "📄 Reports generated for $FILE: $JSON_REPORT"
    echo ""
  else
    echo "❌ File not found: $FILE_PATH"
  fi
done

echo "✅ All EFS tests completed. Reports are available in: $REPORT_DIR"
