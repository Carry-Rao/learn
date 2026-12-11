export default [
  { reg: /\/\*[\s\S]*?\*\//g, type: "comment" },
  { reg: /@[\w-]+/g, type: "keyword" },
  { reg: /(["'])(?:(?!\1)[^\\\n]|\\.)*?\1/g, type: "string" },
  { reg: /[-a-zA-Z]+(?=\s*:)/g, type: "keyword" },
  { reg: /#[\da-fA-F]{3,8}\b/g, type: "number" },
  { reg: /\b\d+(?:\.\d+)?(?:px|em|rem|vh|vw|%|pt|deg|s|ms)?\b/g, type: "number" }
];