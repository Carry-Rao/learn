export default [
  { reg: /\/\/[^\n]*|\/\*[\s\S]*?\*\//g, type: "comment" },
  { reg: /(["'`])(?:(?!\1)[^\\]|\\.)*?\1/g, type: "string" },
  {
    reg: /\b(package|import|func|var|const|type|struct|interface|map|chan|go|defer|select|case|default|if|else|for|range|return|break|continue|switch|fallthrough|goto)\b/g,
    type: "keyword"
  },
  {
    reg: /\b(string|int|int8|int16|int32|int64|uint|uint8|uint16|uint32|uint64|byte|rune|bool|float32|float64|complex64|complex128|error|nil|true|false|make|len|cap|append|copy|delete|new|panic|recover|fmt|os|io|net|http|time|sync|context|errors|strings|strconv)\b/g,
    type: "builtin"
  },
  { reg: /\b\d+(?:\.\d+)?\b/g, type: "number" }
];