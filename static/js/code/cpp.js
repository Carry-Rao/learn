export default [
  { reg: /\/\/[^\n]*|\/\*[\s\S]*?\*\//g, type: "comment" },
  { reg: /(["'])(?:(?!\1)[^\\\n]|\\.)*?\1/g, type: "string" },
  { reg: /^[ \t]*#[ \t]*[A-Za-z_]\w*/gm, type: "preprocessor" },
  {
    reg: /\b(alignas|alignof|and|and_eq|asm|auto|bitand|bitor|bool|break|case|catch|char|char8_t|char16_t|char32_t|class|compl|concept|const|consteval|constexpr|constinit|const_cast|continue|co_await|co_return|co_yield|decltype|default|delete|do|double|dynamic_cast|else|enum|explicit|export|extern|false|float|for|friend|goto|if|inline|int|long|mutable|namespace|new|noexcept|not|not_eq|nullptr|operator|or|or_eq|private|protected|public|register|reinterpret_cast|requires|return|short|signed|sizeof|static|static_assert|static_cast|struct|switch|template|this|thread_local|throw|true|try|typedef|typeid|typename|union|unsigned|using|virtual|void|volatile|wchar_t|while|xor|xor_eq)\b/g,
    type: "keyword"
  },
  {
    reg: /\b(std|size_t|ptrdiff_t|string|string_view|vector|array|deque|list|map|set|multimap|multiset|unordered_map|unordered_set|stack|queue|priority_queue|unique_ptr|shared_ptr|weak_ptr|make_unique|make_shared|move|forward|cout|cerr|cin|endl|optional|variant|tuple|pair|span|ranges|atomic|mutex|lock_guard|unique_lock|scoped_lock|condition_variable|thread|jthread|filesystem|chrono|function|invoke|declval|enable_if|is_same|is_integral)\b/g,
    type: "builtin"
  },
  { reg: /\b(0[xX][\da-fA-F]+|\d+(?:\.\d+)?)\b/g, type: "number" }
];