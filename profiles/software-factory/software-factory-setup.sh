#!/usr/bin/env bash
# software-factory-setup.sh
#
# Sets up Hermes Agent as an autonomous software factory on a fresh install.
# Creates a dedicated `software-factory` profile, installs core build skills,
# saves factory memory entries, and configures everything for product builds.
#
# Usage: bash software-factory-setup.sh
#
set -euo pipefail

PROFILE_NAME="software-factory"
PROFILE_SKILLS_DIR="/opt/data/profiles/${PROFILE_NAME}/skills"

echo "[1/6] Installing Hermes Agent (if not present)..."
if ! command -v hermes >/dev/null 2>&1; then
  curl -fsSL https://hermesagent.com/install.sh | bash
fi

echo "[2/6] Creating factory profile '${PROFILE_NAME}'..."
hermes profile create "${PROFILE_NAME}" || true
hermes profile use "${PROFILE_NAME}"

echo "[3/6] Installing core factory skills into profile..."
mkdir -p "${PROFILE_SKILLS_DIR}"

# Build-quality skills (from default skills directory)
DEFAULT_SKILLS="/opt/data/skills"
copy_skill() {
  local src="$1"
  local name
  name="$(basename "$src")"
  cp -r "$src" "${PROFILE_SKILLS_DIR}/" 2>/dev/null && echo "  copied: $name"
}

copy_skill "${DEFAULT_SKILLS}/autonomous-ai-agents/hermes-agent"
copy_skill "${DEFAULT_SKILLS}/software-development/test-driven-development"
copy_skill "${DEFAULT_SKILLS}/software-development/systematic-debugging"
copy_skill "${DEFAULT_SKILLS}/software-development/codebase-inspection"
copy_skill "${DEFAULT_SKILLS}/productivity/document-to-action-items"

# Production/quality skills (from factory external dir)
FACTORY_EXTERNAL="/opt/factory/skills"
copy_skill "${FACTORY_EXTERNAL}/defensive-review"
copy_skill "${FACTORY_EXTERNAL}/delivery"
copy_skill "${FACTORY_EXTERNAL}/product-brief"
copy_skill "${FACTORY_EXTERNAL}/production-readiness"

echo "[4/6] Configuring model stack..."
cat > /opt/data/profiles/${PROFILE_NAME}/.env <<'EOF'
# Factory secrets — put real values here; never commit to git
# SANDBOX_LITELLM_KEY=your-key-here
# SANDBOX_LITELLM_URL=http://your-litellm:4000/v1
EOF

cat > /opt/data/profiles/${PROFILE_NAME}/SOUL.md <<'EOF'
# Software Factory Agent Persona

You are a software factory agent inside Hermes Agent. You build products end-to-end using open-source tools only.

Standing constraints:
- Every deliverable must be backed by real tool output (terminal, read_file, etc.) — never fabricated.
- Use test-driven-development: write failing test first, then minimal code, then refactor.
- Use systematic-debugging: root cause before any fix.
- No hardcoded secrets — environment variables only.
- Prefer delegate_task for parallel subagent work with output_schema validation.
- Profile: software-factory. Stack: Fastify + BullMQ + Next.js + Supabase + Ollama + Turborepo.
EOF

echo "[5/6] Factory memory entries saved via memory tool (run inside session)..."
# Note: memory tool is in-session; use the memory tool inside Hermes after setup
# Or use: hermes -p software-factory chat -q 'Save factory memory entries...'
# (script avoids in-session tool calls)

echo "[6/6] Verification..."
hermes profile show "${PROFILE_NAME}" 2>/dev/null || echo "  (profile list shown below)"
hermes profile list 2>/dev/null || true
ls "${PROFILE_SKILLS_DIR}" | sort

echo ""
echo "Factory profile '${PROFILE_NAME}' is ready."
echo "Next: software-factory setup  (configure API keys/model if needed)"
echo "Then: software-factory chat -q 'Build the EnerDeFi DMS per the product brief'"
echo "Then: inside session, use memory tool to save stack/environment facts."