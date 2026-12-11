export default [
  { reg: /\/\/[^\n]*|\/\*[\s\S]*?\*\//g, type: "comment" },
  { reg: /(["'])(?:(?!\1)[^\\\n]|\\.)*?\1/g, type: "string" },
  { reg: /^[ \t]*#[ \t]*[A-Za-z_]\w*/gm, type: "preprocessor" },
  {
    reg: /\b(alignas|alignof|auto|bool|break|case|char|const|continue|default|do|double|else|enum|extern|float|for|goto|if|inline|int|long|register|restrict|return|short|signed|sizeof|static|struct|switch|typedef|union|unsigned|void|volatile|while|_Atomic|_Bool|_Complex|_Thread_local)\b/g,
    type: "keyword"
  },
  {
    reg: /\b(NULL|EOF|size_t|ssize_t|u?int(?:8|16|32|64)_t|FILE|malloc|calloc|realloc|free|printf|fprintf|sprintf|snprintf|memcpy|memset|memmove|strlen|strcmp|strncmp|strcpy|strncpy|open|close|read|write|ioctl|kmalloc|kzalloc|kfree|printk|copy_to_user|copy_from_user|container_of|EXPORT_SYMBOL|MODULE_LICENSE)\b/g,
    type: "builtin"
  },
  { reg: /\b(0[xX][\da-fA-F]+|\d+(?:\.\d+)?)\b/g, type: "number" }
];