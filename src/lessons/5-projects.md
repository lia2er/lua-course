=== Проєкти

# p-expenses | Журнал витрат | Розбір тексту, групування, звіт

Перший проєкт збирає все з розділів про рядки й таблиці. Є текстовий журнал витрат:

```text
2026-03-01 food 250
2026-03-01 taxi 180
2026-03-02 food 90
2026-03-04 books 420
```

Треба перетворити його на звіт. Рухатимемося трьома кроками, і в кожному наступному готовий код попереднього вже буде в редакторі.

:::task pe-parse | Крок 1. Розібрати рядок | 2
Функція `parseLine(line)` повертає таблицю з полями `date` (рядок), `category` (рядок) та `amount` (число). Якщо рядок має інший вигляд, поверни `nil`.
@start
local function parseLine(line)

end

local e = parseLine("2026-03-01 food 250")
if e then print(e.date, e.category, e.amount) end
@hint
Три частини без пробілів: `line:match("^(%S+)%s+(%a+)%s+(%d+)$")`.
@hint
Дату можна перевірити точніше: `%d%d%d%d%-%d%d%-%d%d`. Дефіс у шаблоні особливий, тому перед ним `%`.
@solution
local function parseLine(line)
  local date, category, amount =
    line:match("^(%d%d%d%d%-%d%d%-%d%d)%s+(%a+)%s+(%d+)$")
  if not date then return nil end
  return {date = date, category = category, amount = tonumber(amount)}
end

local e = parseLine("2026-03-01 food 250")
if e then print(e.date, e.category, e.amount) end
@tests
> parseLine("2026-03-01 food 250") => {date = "2026-03-01", category = "food", amount = 250}
> parseLine("2026-12-31   gifts   1200") => {date = "2026-12-31", category = "gifts", amount = 1200}
> parseLine("просто текст") => nil
> parseLine("") => nil
:::

:::task pe-group | Крок 2. Суми за категоріями | 2
Функція `summarize(text)` розбирає весь журнал і повертає словник «категорія → сума». Неправильні рядки пропускай.
@start
local function parseLine(line)
  local date, category, amount =
    line:match("^(%d%d%d%d%-%d%d%-%d%d)%s+(%a+)%s+(%d+)$")
  if not date then return nil end
  return {date = date, category = category, amount = tonumber(amount)}
end

local function summarize(text)

end

local journal = [[
2026-03-01 food 250
2026-03-01 taxi 180
??? зіпсований рядок
2026-03-02 food 90
]]

for category, sum in pairs(summarize(journal) or {}) do
  print(category, sum)
end
@hint
Рядки перебирає `text:gmatch("[^\n]+")`.
@hint
Далі прийом з уроку про словники: `sums[c] = (sums[c] or 0) + e.amount`.
@solution
local function parseLine(line)
  local date, category, amount =
    line:match("^(%d%d%d%d%-%d%d%-%d%d)%s+(%a+)%s+(%d+)$")
  if not date then return nil end
  return {date = date, category = category, amount = tonumber(amount)}
end

local function summarize(text)
  local sums = {}
  for line in text:gmatch("[^\n]+") do
    local e = parseLine(line)
    if e then
      sums[e.category] = (sums[e.category] or 0) + e.amount
    end
  end
  return sums
end

local journal = [[
2026-03-01 food 250
2026-03-01 taxi 180
??? зіпсований рядок
2026-03-02 food 90
]]

for category, sum in pairs(summarize(journal) or {}) do
  print(category, sum)
end
@tests
> summarize(journal) => {food = 340, taxi = 180}
> summarize("2026-01-01 a 1\n2026-01-02 a 2\n2026-01-03 a 3") => {a = 6}
> summarize("") => {}
:::

:::task pe-report | Крок 3. Звіт | 3
Функція `report(sums)` повертає **один рядок** зі звітом: категорії від найбільшої суми, у кінці — підсумок. Назва займає 8 позицій (ліворуч), сума — 6 (праворуч). Рядки розділяє `\n`, після останнього його немає.

```text
food       340
taxi       180
--------------
total      520
```

Лінія складається з 14 дефісів. Якщо суми рівні, впорядкуй категорії за алфавітом.
@start
local function report(sums)

end

print(report({taxi = 180, food = 340}))
@hint
Словник відсортувати не можна. Спершу склади список: `{name = k, sum = v}` для кожної пари.
@hint
Один рядок звіту: `string.format("%-8s%6d", name, sum)`.
@hint
Збирай рядки в таблицю `lines`, а наприкінці поверни `table.concat(lines, "\n")`.
@solution
local function report(sums)
  local items, total = {}, 0
  for name, sum in pairs(sums) do
    items[#items + 1] = {name = name, sum = sum}
    total = total + sum
  end
  table.sort(items, function(a, b)
    if a.sum ~= b.sum then return a.sum > b.sum end
    return a.name < b.name
  end)

  local lines = {}
  for _, item in ipairs(items) do
    lines[#lines + 1] = string.format("%-8s%6d", item.name, item.sum)
  end
  lines[#lines + 1] = ("-"):rep(14)
  lines[#lines + 1] = string.format("%-8s%6d", "total", total)
  return table.concat(lines, "\n")
end

print(report({taxi = 180, food = 340}))
@tests
> report({taxi = 180, food = 340}) => "food       340\ntaxi       180\n--------------\ntotal      520"
> report({b = 5, a = 5}) => "a            5\nb            5\n--------------\ntotal       10"
> report({}) => "--------------\ntotal        0"
:::

# p-calc | Калькулятор | Токени, стек і таблиця операцій

Напишемо калькулятор виразів у **зворотному польському записі**: спершу числа, потім дія. Дужки в ньому не потрібні.

```text
звичайний запис     зворотний
3 + 4               3 4 +
(1 + 2) * 5         1 2 + 5 *
```

Обчислювати його легко. Ідемо зліва направо: число кладемо в стек, а для знака знімаємо два верхні числа, рахуємо й кладемо результат назад. Наприкінці в стеку лишається відповідь.

```text
1 2 + 5 *
1       стек: 1
2       стек: 1 2
+       стек: 3
5       стек: 3 5
*       стек: 15
```

:::task pc-tokens | Крок 1. Токени | 1
Функція `tokenize(s)` ділить вираз на частини, розділені пробілами. Числа мають стати числами, знаки лишаються рядками.
@start
local function tokenize(s)

end

for _, t in ipairs(tokenize("1 2.5 +") or {}) do
  print(type(t), t)
end
@hint
Частини без пробілів перебирає `s:gmatch("%S+")`.
@hint
`tonumber(part) or part` лишить знак рядком.
@solution
local function tokenize(s)
  local tokens = {}
  for part in s:gmatch("%S+") do
    tokens[#tokens + 1] = tonumber(part) or part
  end
  return tokens
end

for _, t in ipairs(tokenize("1 2.5 +") or {}) do
  print(type(t), t)
end
@tests
> tokenize("1 2.5 +") => {1, 2.5, "+"}
> tokenize("  10   -4 * ") => {10, -4, "*"}
> tokenize("") => {}
:::

:::task pc-eval | Крок 2. Обчислення | 2
Функція `eval(s)` повертає значення виразу. Підтримай `+`, `-`, `*`, `/`. Зваж на порядок: у `10 4 -` від десяти віднімаємо чотири.
@start
local function tokenize(s)
  local tokens = {}
  for part in s:gmatch("%S+") do
    tokens[#tokens + 1] = tonumber(part) or part
  end
  return tokens
end

local ops = {
  ["+"] = function(a, b) return a + b end,
  -- додай решту
}

local function eval(s)

end

print(eval("1 2 + 5 *"))
@hint
Якщо `type(token) == "number"`, клади в стек. Інакше це ключ у таблиці `ops`.
@hint
Верхнє число — це **другий** операнд: спершу `local b = table.remove(stack)`, потім `local a = table.remove(stack)`.
@solution
local function tokenize(s)
  local tokens = {}
  for part in s:gmatch("%S+") do
    tokens[#tokens + 1] = tonumber(part) or part
  end
  return tokens
end

local ops = {
  ["+"] = function(a, b) return a + b end,
  ["-"] = function(a, b) return a - b end,
  ["*"] = function(a, b) return a * b end,
  ["/"] = function(a, b) return a / b end,
}

local function eval(s)
  local stack = {}
  for _, token in ipairs(tokenize(s)) do
    if type(token) == "number" then
      stack[#stack + 1] = token
    else
      local b = table.remove(stack)
      local a = table.remove(stack)
      stack[#stack + 1] = ops[token](a, b)
    end
  end
  return stack[1]
end

print(eval("1 2 + 5 *"))
@tests
> eval("3 4 +") => 7
> eval("1 2 + 5 *") => 15
> eval("10 4 -") => 6
> eval("20 5 /") => 4
> eval("2 3 4 * +") => 14
> eval("42") => 42
:::

:::task pc-safe | Крок 3. Без падінь | 3
Користувачі помиляються, тож `calc(s)` ніколи не має падати. Правильний вираз дає число. Інакше поверни `nil` та пояснення:

- `"невідома дія: x"`, якщо трапився незнайомий знак `x`;
- `"бракує чисел"`, якщо для дії в стеку менше ніж два числа;
- `"неповний вираз"`, якщо наприкінці в стеку не рівно одне число.
@start
local ops = {
  ["+"] = function(a, b) return a + b end,
  ["-"] = function(a, b) return a - b end,
  ["*"] = function(a, b) return a * b end,
  ["/"] = function(a, b) return a / b end,
}

local function calc(s)

end

print(calc("1 2 +"))
print(calc("1 2 ^"))
print(calc("1 +"))
print(calc("1 2"))
@hint
Візьми за основу `eval` з минулого кроку і додай перевірки з `return nil, "..."`.
@hint
Незнайомий знак — це коли `ops[token]` дає `nil`. Перевір його раніше, ніж кількість чисел.
@solution
local ops = {
  ["+"] = function(a, b) return a + b end,
  ["-"] = function(a, b) return a - b end,
  ["*"] = function(a, b) return a * b end,
  ["/"] = function(a, b) return a / b end,
}

local function calc(s)
  local stack = {}
  for token in s:gmatch("%S+") do
    local number = tonumber(token)
    if number then
      stack[#stack + 1] = number
    else
      local op = ops[token]
      if not op then
        return nil, "невідома дія: " .. token
      end
      if #stack < 2 then
        return nil, "бракує чисел"
      end
      local b = table.remove(stack)
      local a = table.remove(stack)
      stack[#stack + 1] = op(a, b)
    end
  end
  if #stack ~= 1 then
    return nil, "неповний вираз"
  end
  return stack[1]
end

print(calc("1 2 +"))
print(calc("1 2 ^"))
print(calc("1 +"))
print(calc("1 2"))
@tests
> calc("1 2 +") => 3
> calc("2 3 4 * +") => 14
> calc("1 2 ^") => nil, "невідома дія: ^"
> calc("1 +") => nil, "бракує чисел"
> calc("1 2") => nil, "неповний вираз"
> calc("") => nil, "неповний вираз"
:::

# p-life | Гра «Життя» | Двовимірна сітка та симуляція

Гру придумав математик Джон Конвей 1970 року. Є сітка, кожна клітинка жива або мертва. Щокроку все змінюється за двома правилами:

- жива клітинка виживає, якщо має 2 або 3 живих сусідів;
- мертва оживає, якщо сусідів рівно 3.

Сусідів у клітинки до восьми, разом з діагональними. Сітку зберігаємо як таблицю рядків, де 1 — жива, а 0 — мертва:

```lua
local grid = {
  {0, 1, 0},
  {0, 1, 0},
  {0, 1, 0},
}

print(grid[1][2])        -- рядок 1, стовпець 2

for _, row in ipairs(grid) do
  local line = {}
  for x, cell in ipairs(row) do
    line[x] = cell == 1 and "●" or "·"
  end
  print(table.concat(line, " "))
end
```

:::task pl-count | Крок 1. Сусіди | 2
Функція `neighbors(grid, y, x)` рахує живих сусідів клітинки в рядку `y`, стовпці `x`. Саму клітинку не рахуй. За межами сітки живих немає.
@start
local function neighbors(grid, y, x)

end

local grid = {
  {1, 1, 0},
  {0, 1, 0},
  {0, 0, 0},
}
print(neighbors(grid, 2, 2))   -- 2
print(neighbors(grid, 1, 1))   -- 2
@hint
Два вкладені цикли: `for dy = -1, 1` та `for dx = -1, 1`. Випадок, коли обидва дорівнюють 0, пропусти.
@hint
Рядка може не бути, і звернення `grid[0][1]` дасть помилку. Безпечно так: `local row = grid[y + dy]`, далі `if row and row[x + dx] == 1`.
@solution
local function neighbors(grid, y, x)
  local count = 0
  for dy = -1, 1 do
    local row = grid[y + dy]
    for dx = -1, 1 do
      if row and row[x + dx] == 1 and not (dy == 0 and dx == 0) then
        count = count + 1
      end
    end
  end
  return count
end

local grid = {
  {1, 1, 0},
  {0, 1, 0},
  {0, 0, 0},
}
print(neighbors(grid, 2, 2))   -- 2
print(neighbors(grid, 1, 1))   -- 2
@tests
> neighbors(grid, 2, 2) => 2
> neighbors(grid, 1, 1) => 2
> neighbors(grid, 3, 3) => 1
> neighbors({{1, 1, 1}, {1, 1, 1}, {1, 1, 1}}, 2, 2) => 8
> neighbors({{1}}, 1, 1) => 0
:::

:::task pl-step | Крок 2. Нове покоління | 3
Функція `step(grid)` повертає **нову** сітку після одного кроку. Стару змінювати не можна: сусідів рахуємо за попереднім станом. Коли все готово, побачиш, як «планер» повзе сіткою.
@start
local function neighbors(grid, y, x)
  local count = 0
  for dy = -1, 1 do
    local row = grid[y + dy]
    for dx = -1, 1 do
      if row and row[x + dx] == 1 and not (dy == 0 and dx == 0) then
        count = count + 1
      end
    end
  end
  return count
end

local function step(grid)

end

local function draw(grid)
  for _, row in ipairs(grid) do
    local line = {}
    for x, cell in ipairs(row) do
      line[x] = cell == 1 and "●" or "·"
    end
    print(table.concat(line, " "))
  end
  print()
end

local glider = {
  {0, 1, 0, 0, 0, 0},
  {0, 0, 1, 0, 0, 0},
  {1, 1, 1, 0, 0, 0},
  {0, 0, 0, 0, 0, 0},
  {0, 0, 0, 0, 0, 0},
  {0, 0, 0, 0, 0, 0},
}

for _ = 1, 5 do
  draw(glider)
  glider = step(glider) or glider
end
@hint
Створи `next = {}`, а для кожного рядка — `next[y] = {}`.
@hint
Умова життя: `n == 3 or (cell == 1 and n == 2)`.
@solution
local function neighbors(grid, y, x)
  local count = 0
  for dy = -1, 1 do
    local row = grid[y + dy]
    for dx = -1, 1 do
      if row and row[x + dx] == 1 and not (dy == 0 and dx == 0) then
        count = count + 1
      end
    end
  end
  return count
end

local function step(grid)
  local new = {}
  for y, row in ipairs(grid) do
    new[y] = {}
    for x, cell in ipairs(row) do
      local n = neighbors(grid, y, x)
      new[y][x] = (n == 3 or (cell == 1 and n == 2)) and 1 or 0
    end
  end
  return new
end

local function draw(grid)
  for _, row in ipairs(grid) do
    local line = {}
    for x, cell in ipairs(row) do
      line[x] = cell == 1 and "●" or "·"
    end
    print(table.concat(line, " "))
  end
  print()
end

local glider = {
  {0, 1, 0, 0, 0, 0},
  {0, 0, 1, 0, 0, 0},
  {1, 1, 1, 0, 0, 0},
  {0, 0, 0, 0, 0, 0},
  {0, 0, 0, 0, 0, 0},
  {0, 0, 0, 0, 0, 0},
}

for _ = 1, 5 do
  draw(glider)
  glider = step(glider) or glider
end
@tests
> step({{0, 1, 0}, {0, 1, 0}, {0, 1, 0}}) => {{0, 0, 0}, {1, 1, 1}, {0, 0, 0}}
> step({{1, 1}, {1, 1}}) => {{1, 1}, {1, 1}}
> step({{0, 0, 0}, {0, 1, 0}, {0, 0, 0}}) => {{0, 0, 0}, {0, 0, 0}, {0, 0, 0}}
__test("Стара сітка не змінилася", function()
  local g = {{0, 1, 0}, {0, 1, 0}, {0, 1, 0}}
  step(g)
  __eq(g, {{0, 1, 0}, {0, 1, 0}, {0, 1, 0}})
end)
:::

## Куди далі

- **Ігри.** [LÖVE](https://love2d.org) — двовимірний рушій, де вся гра пишеться на Lua. «Життя» з вікном і мишкою стане гарною першою програмою.
- **Roblox.** Там працює Luau, діалект Lua з типами. Майже все з цього курсу підходить без змін.
- **Neovim.** Конфіг і плагіни пишуть на Lua, там використовується LuaJIT, сумісний з Lua 5.1. У ньому немає `//` та цілих чисел, решта знайома.
- **Книжка.** *Programming in Lua* від автора мови Роберту Ієрузалімські. [Перше видання](https://www.lua.org/pil/) читається безкоштовно, хоч і описує версію 5.0.
- **Довідник.** [Повний опис Lua 5.4](https://www.lua.org/manual/5.4/), короткий і точний.
