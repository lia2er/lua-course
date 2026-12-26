## Змінні й типи

```text
local x = 5              ціле число
local s = "текст"        рядок
local ok = true          логічне значення
local none = nil         «нічого»
local a, b = 1, 2        кілька одразу
a, b = b, a              обмін
type(x)                  "number"
tostring(5)  tonumber("5")
```

## Оператори

```text
+ - * /        / завжди дає дробове
//  %          ділення вниз, остача
^              степінь
..             склеювання рядків
#t             довжина списку або рядка (в байтах)
== ~= < > <= >=
and or not     хибні лише nil та false
x or 10        запасне значення
c and a or b   короткий if
```

## Умови та цикли

```text
if a then ... elseif b then ... else ... end

for i = 1, 10 do ... end
for i = 10, 1, -1 do ... end
for i, v in ipairs(list) do ... end
for k, v in pairs(t) do ... end
while умова do ... end
repeat ... until умова
break
goto continue   ...   ::continue::
```

## Функції

```text
local function f(a, b)
  b = b or 1
  return a, b
end

local g = function(...) return select("#", ...) end
```

## Рядки

```text
s:upper()  s:lower()  s:rep(3, "-")  s:reverse()
s:sub(1, 3)  s:sub(-3)
s:find("a", 1, true)     пошук звичайного тексту
s:match("(%d+)")         дістати частину
s:gmatch("%S+")          перебрати збіги
s:gsub("a", "b")         замінити
string.format("%s %d %.2f %5d %-5s", ...)
utf8.len(s)              кількість символів
```

## Шаблони

```text
%d цифра   %a літера   %w обидва
%s пробіл  .  будь-що
%D %A %W %S            протилежне
[abc]  [^abc]  [a-z]   набір
+ * - ?                1+, 0+, 0+ найменше, 0 або 1
^ $                    початок, кінець
%.                     сама крапка
```

## Таблиці

```text
local list = {10, 20, 30}      list[1]
local map = {name = "Іра"}     map.name   map["name"]
table.insert(list, v)          у кінець
table.insert(list, 1, v)       на початок
table.remove(list, i)
table.concat(list, ", ")
table.sort(list, function(a, b) return a > b end)
table.unpack(list)
map.name = nil                 видалити ключ
```

## Числа

```text
math.floor  math.ceil  math.abs  math.sqrt
math.min  math.max  math.pi
math.random(1, 6)
math.floor(x + 0.5)            округлити
math.type(x)                   "integer" або "float"
```

## Помилки

```text
error("текст")
assert(умова, "текст")
local ok, res = pcall(f, a, b)
return nil, "пояснення"
```

## Клас

```text
local Hero = {}
Hero.__index = Hero

function Hero.new(name)
  return setmetatable({name = name}, Hero)
end

function Hero:hello()
  return "Я " .. self.name
end

-- нащадок
local Mage = setmetatable({}, {__index = Hero})
Mage.__index = Mage
```

## Корутини

```text
local co = coroutine.create(f)
coroutine.resume(co, ...)      true, значення
coroutine.yield(...)
coroutine.status(co)           "suspended", "dead"
for x in coroutine.wrap(f) do ... end
```
