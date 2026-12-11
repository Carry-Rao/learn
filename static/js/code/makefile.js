export default [
  { reg: /#[^\n]*/g, type: "comment" },
  { reg: /\b(ifeq|ifneq|ifdef|ifndef|else|endif|include|-include|define|endef|export|unexport|override|vpath)\b/g, type: "keyword" },
  { reg: /^[ \t]*[A-Za-z_][\w]*[ \t]*[:+?]?=/gm, type: "attr" },
  { reg: /^[A-Za-z0-9_./%$()-]+(?=\s*:)/gm, type: "tag" },
  { reg: /\$\([^)]+\)|\$\{[^}]+\}|\$[@<^?*+%]/g, type: "builtin" },
  { reg: /\b\d+\b/g, type: "number" }
];