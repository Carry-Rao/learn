export default [
  { reg: /<!--[\s\S]*?-->/g, type: "comment" },
  { reg: /<!DOCTYPE[^>]*>/gi, type: "comment" },
  { reg: /<\/?[a-zA-Z][\w:-]*/g, type: "tag" },
  { reg: /\b[\w:-]+(?=\s*=)/g, type: "attr" },
  { reg: /(["'])(?:(?!\1)[^\\\n]|\\.)*?\1/g, type: "string" }
];