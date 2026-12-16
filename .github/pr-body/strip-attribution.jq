include "attribution";
split("\n")
| map(select(test(attribution; "i") | not))
| reduce .[] as $line ([]; if ($line | test("^\\s*$")) and (length == 0 or (last | test("^\\s*$"))) then . else . + [$line] end)
| until(length == 0 or (last | test("^\\s*(---)?\\s*$") | not); .[:-1])
| join("\n")
