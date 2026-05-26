import { type NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { input, docType, language } = body;

    if (!input?.trim()) return NextResponse.json({ error: "No code provided" }, { status: 400 });

    // Detect language
    const lang = language || (() => {
      if (/^(import |export |const |let |var |function |class |async )/m.test(input) || /=>|\.then\(|\.map\(/m.test(input)) return "javascript";
      if (/^(def |class |import |from |if __name__)/m.test(input)) return "python";
      if (/^(func |package |type |struct )/m.test(input)) return "go";
      if (/^(fn |let |pub |impl |use |mod )/m.test(input)) return "rust";
      if (/^(public |private |class |interface |@)/m.test(input)) return "java";
      return "unknown";
    })();

    // Extract functions/methods
    const functions: Array<{ name: string; params: string[]; returnType: string; line: number }> = [];
    const lines = input.split("\n");

    // JavaScript/TypeScript function detection
    const jsFnRegex = /(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(([^)]*)\)(?:\s*:\s*(\w+))?/g;
    const arrowRegex = /(?:export\s+)?(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?\(([^)]*)\)(?:\s*:\s*(\w+))?\s*=>/g;
    const methodRegex = /(?:async\s+)?(\w+)\s*\(([^)]*)\)(?:\s*:\s*(\w+))?\s*\{/g;

    let m;
    const seen = new Set<string>();

    for (const regex of [jsFnRegex, arrowRegex, methodRegex]) {
      while ((m = regex.exec(input)) !== null) {
        if (!seen.has(m[1])) {
          seen.add(m[1]);
          const params = m[2] ? m[2].split(",").map(p => p.trim().split(":")[0].trim()).filter(Boolean) : [];
          functions.push({ name: m[1], params, returnType: m[3] || "void", line: input.slice(0, m.index).split("\n").length });
        }
      }
    }

    // Python function detection
    const pyFnRegex = /(?:async\s+)?def\s+(\w+)\s*\(([^)]*)\)(?:\s*->\s*(\w+))?/g;
    while ((m = pyFnRegex.exec(input)) !== null) {
      if (!seen.has(m[1])) {
        seen.add(m[1]);
        const params = m[2] ? m[2].split(",").map(p => p.trim().split(":")[0].trim().replace(/self,?\s?/, "")).filter(Boolean) : [];
        functions.push({ name: m[1], params, returnType: m[3] || "None", line: input.slice(0, m.index).split("\n").length });
      }
    }

    // Generate documentation based on type
    const dt = (docType || "readme").toLowerCase();
    let output = "";

    if (dt === "readme") {
      const fnList = functions.map(f => `- \`${f.name}(${f.params.join(", ")})\` — ${f.returnType}`).join("\n") || "- No functions detected";
      output = `# Project Documentation\n\n## Overview\n\nThis module provides functionality for automated code processing.\n\n## Functions\n\n${fnList}\n\n## Usage\n\n\`\`\`${lang}\n${functions.length > 0 ? `${functions[0].name}(${functions[0].params.join(", ")})` : "// Example usage"}\n\`\`\`\n\n## Installation\n\n\`\`\`bash\nnpm install\n\`\`\`\n\n## License\n\nMIT`;
    } else if (dt === "jsdoc" || dt === "docstring") {
      output = functions.map(f => {
        if (lang === "python") {
          return `def ${f.name}(${f.params.join(", ")}):\n    """${f.name} function.\n\n    ${f.params.map(p => `    ${p} : Any — Description of ${p}`).join("\n")}\n    Returns:\n        ${f.returnType}: Description of return value\n    """`;
        }
        return `/**\n * ${f.name}\n *\n${f.params.map(p => ` * @param {any} ${p} — Description`).join("\n")}\n * @returns {${f.returnType}} Description\n */`;
      }).join("\n\n") || "// No functions detected to document";
    } else if (dt === "api") {
      output = functions.map(f => {
        const method = f.name.startsWith("get") ? "GET" : f.name.startsWith("delete") ? "DELETE" : f.name.startsWith("update") || f.name.startsWith("put") ? "PUT" : "POST";
        return `### ${method} \`/${f.name.replace(/([A-Z])/g, "-$1").toLowerCase()}\`\n\n**Parameters:**\n${f.params.map(p => `- \`${p}\` (query) — Description`).join("\n") || "- None"}\n\n**Returns:** \`${f.returnType}\`\n\n**Example:**\n\`\`\`bash\ncurl -X ${method} /api/${f.name.replace(/([A-Z])/g, "-$1").toLowerCase()}\n\`\`\``;
      }).join("\n\n") || "# API Documentation\n\nNo API endpoints detected.";
    } else {
      output = functions.map(f => `### ${f.name}\n\nParameters: ${f.params.join(", ") || "none"}\nReturns: ${f.returnType}`).join("\n\n") || "No documentation generated.";
    }

    return NextResponse.json({
      language: lang,
      docType: dt,
      functions: functions.length,
      output,
      stats: { totalFunctions: functions.length, totalParams: functions.reduce((a, f) => a + f.params.length, 0), inputLines: lines.length },
    });
  } catch {
    return NextResponse.json({ error: "Failed to generate documentation" }, { status: 500 });
  }
}
