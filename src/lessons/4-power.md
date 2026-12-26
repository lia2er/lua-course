=== Сильні сторони Lua

# closures | Функції як значення | Замикання, map і власні ітератори

Функцію можна покласти в змінну, у таблицю, передати як аргумент або повернути з іншої функції:

```lua
local ops = {
  add = function(a, b) return a + b end,
  mul = function(a, b) return a * b end,
}
print(ops.add(3, 4), ops.mul(3, 4))

local function twice(f, x)
  return f(f(x))
end
print(twice(math.sqrt, 81))
```

## Замикання

Внутрішня функція **пам’ятає** змінні, серед яких її створили, навіть коли зовнішня вже завершилась:

```lua
local function newCounter()
  local count = 0
  return function()
    count = count + 1
    return count
  end
end

local likes = newCounter()
local views = newCounter()
print(likes(), likes(), likes())
print(views())   -- у кожного лічильника власний count
```

До `count` не дістатися ззовні, тільки через повернену функцію. Так у Lua роблять приховані дані.

## Власний ітератор

Цикл `for ... in` викликає функцію знову й знову, доки вона не поверне `nil`. Замикання тут саме до речі:

```lua
local function countdown(n)
  return function()
    if n > 0 then
      n = n - 1
      return n + 1
    end
  end
end

for i in countdown(3) do print(i) end
print("Поїхали!")
```

:::quiz
? `local f = newCounter(); f(); f(); local g = f; print(g())` — що виведе?
- 1
- 2
+ 3
= `g` — це та сама функція, що й `f`, з тим самим `count`. Новий лічильник дає лише виклик `newCounter()`.
:::

:::task clo-map | map | 1
Функція `map(list, fn)` повертає новий список, де кожен елемент замінено на `fn(елемент)`.
@start
local function map(list, fn)

end

local squares = map({1, 2, 3}, function(x) return x * x end)
print(table.concat(squares or {}, " "))
@hint
Усередині циклу: `result[i] = fn(x)`.
@solution
local function map(list, fn)
  local result = {}
  for i, x in ipairs(list) do
    result[i] = fn(x)
  end
  return result
end

local squares = map({1, 2, 3}, function(x) return x * x end)
print(table.concat(squares or {}, " "))
@tests
> map({1, 2, 3}, function(x) return x * x end) => {1, 4, 9}
> map({"a", "b"}, string.upper) => {"A", "B"}
> map({}, print) => {}
:::

:::task clo-wallet | Гаманець | 2
Функція `newWallet(money)` повертає **дві** функції: перша додає суму, друга повертає поточний залишок. Кожен гаманець живе окремо.
@start
local function newWallet(money)

end

local add, balance = newWallet(100)
if add then
  add(50)
  add(-30)
  print(balance())   -- 120
end
@hint
Параметр `money` — це теж локальна змінна, тож її можна змінювати з внутрішніх функцій.
@hint
Поверни обидві одразу: `return function(x) ... end, function() ... end`.
@solution
local function newWallet(money)
  local function add(x)
    money = money + x
  end
  local function balance()
    return money
  end
  return add, balance
end

local add, balance = newWallet(100)
if add then
  add(50)
  add(-30)
  print(balance())   -- 120
end
@tests
__test("100 + 50 - 30 = 120", function()
  local a, b = newWallet(100)
  a(50) a(-30)
  __eq(b(), 120)
end)
__test("Гаманці незалежні", function()
  local a1, b1 = newWallet(0)
  local a2, b2 = newWallet(10)
  a1(5)
  __eq(b1(), 5)
  __eq(b2(), 10)
end)
:::

:::task clo-iter | За алфавітом | 3
`pairs` видає ключі як заманеться. Напиши ітератор `sortedPairs(t)`, що обходить таблицю за впорядкованими ключами й видає ключ та значення.
@start
local function sortedPairs(t)

end

local ages = {Zoe = 31, Ada = 36, Max = 25}
for name, age in sortedPairs(ages) do
  print(name, age)
end
@hint
Спершу збери всі ключі в окремий список і відсортуй його.
@hint
Поверни функцію, що пам’ятає номер `i`: збільшує його й повертає `keys[i], t[keys[i]]`.
@hint
Коли ключі скінчаться, `keys[i]` буде `nil`. Звертатися до `t[nil]` для читання дозволено, результат теж `nil`.
@solution
local function sortedPairs(t)
  local keys = {}
  for k in pairs(t) do
    keys[#keys + 1] = k
  end
  table.sort(keys)

  local i = 0
  return function()
    i = i + 1
    return keys[i], t[keys[i]]
  end
end

local ages = {Zoe = 31, Ada = 36, Max = 25}
for name, age in sortedPairs(ages) do
  print(name, age)
end
@tests
>out "Ada\t36\nMax\t25\nZoe\t31"
__test("Числові ключі теж по порядку", function()
  local seen = {}
  for k, v in sortedPairs({[30] = "c", [10] = "a", [20] = "b"}) do seen[#seen + 1] = k .. v end
  __eq(seen, {"10a", "20b", "30c"})
end)
__test("Порожня таблиця", function()
  for _ in sortedPairs({}) do error("цикл не мав виконатися") end
end)
:::

# patterns | Шаблони рядків | match, gmatch, gsub

Шаблони Lua схожі на регулярні вирази, але простіші. Замість `\` тут знак `%`:

```text
%d  цифра             +  один або більше
%a  латинська літера  *  нуль або більше
%w  літера чи цифра   -  якнайменше
%s  пробіл            ?  нуль або один
.   будь-який символ  ^  початок, $ кінець
```

Велика літера означає протилежне: `%D` — усе, крім цифр. `[abc]` — один зі списку, `[^abc]` — будь-який інший.

## match: дістати частину

Дужки в шаблоні вказують, що саме повернути:

```lua
local log = "2026-03-15 ERROR disk full"

print(log:match("%d+"))                    -- перше число
print(log:match("(%d+)-(%d+)-(%d+)"))      -- три частини дати
print(log:match("%u%u+"))                  -- слово великими
print(log:match("WARN"))                   -- не знайдено: nil
```

## gmatch: перебрати всі збіги

```lua
for word in ("one, two;three"):gmatch("%a+") do
  print(word)
end

local config = "width=800 height=600"
for key, value in config:gmatch("(%w+)=(%w+)") do
  print(key, value)
end
```

## gsub: замінити

Повертає новий рядок і кількість замін. Замість тексту можна передати функцію або таблицю:

```lua
print(("a-b-c"):gsub("-", "+"))
print(("ціна 100, знижка 20"):gsub("%d+", function(n)
  return n * 2
end))
print(("Привіт, $name!"):gsub("%$(%w+)", {name = "Олено"}))
```

> Символи `( ) . % + - * ? [ ^ $` мають особливе значення. Щоб знайти саме символ, постав перед ним `%`: крапка — це `%.`

Кирилиця займає по два байти, тому `%a` її не розпізнає. Слова українською шукай як «усе, крім пробілів»: `%S+`.

:::quiz
? Що поверне `("v5.4.7"):match("%d+%.%d+")`?
- 5.4.7
+ 5.4
- v5.4
= Шаблон описує число, крапку й ще одне число. Збіг закінчується на `5.4`.
:::

:::task pat-trim | Зайві пробіли | 1
Функція `trim(s)` прибирає пробіли на початку й у кінці рядка, а всередині лишає.
@start
local function trim(s)

end

print("[" .. (trim("  hello world  ") or "") .. "]")
@hint
Пробіли на початку описує `^%s+`, у кінці — `%s+$`. Їх можна замінити на порожній рядок.
@hint
В один крок: `s:match("^%s*(.-)%s*$")`. Мінус бере якнайменше символів, тому кінцеві пробіли не потраплять у дужки.
@solution
local function trim(s)
  return s:match("^%s*(.-)%s*$")
end

print("[" .. (trim("  hello world  ") or "") .. "]")
@tests
> trim("  hello world  ") => "hello world"
> trim("ok") => "ok"
> trim("\t tab\n") => "tab"
> trim("   ") => ""
:::

:::task pat-time | Котра година | 2
Функція `parseTime(s)` розбирає рядок на зразок `"08:45"` і повертає два **числа**: години й хвилини. Якщо формат неправильний або такого часу не буває, поверни `nil`.
@start
local function parseTime(s)

end

print(parseTime("08:45"))
print(parseTime("25:00"))
print(parseTime("abc"))
@hint
Прив’яжи шаблон до початку й кінця: `s:match("^(%d%d):(%d%d)$")`.
@hint
`match` повертає рядки. Спершу перевір, що вони не `nil`, потім перетвори через `tonumber`.
@solution
local function parseTime(s)
  local h, m = s:match("^(%d%d):(%d%d)$")
  if not h then return nil end
  h, m = tonumber(h), tonumber(m)
  if h > 23 or m > 59 then return nil end
  return h, m
end

print(parseTime("08:45"))
print(parseTime("25:00"))
print(parseTime("abc"))
@tests
> parseTime("08:45") => 8, 45
> parseTime("23:59") => 23, 59
> parseTime("24:00") => nil
> parseTime("12:60") => nil
> parseTime("1:30") => nil
> parseTime("12:30pm") => nil
:::

:::task pat-config | Розбір налаштувань | 2
Функція `parseConfig(text)` отримує текст із рядками `ключ = значення` і повертає словник. Числові значення мають стати числами, решта лишається рядками. Ключі складаються з латинських літер. Рядки, що починаються з `#`, — коментарі.
@start
local text = [[
# window
width = 800
title = My Game
speed=1.5
]]

local function parseConfig(text)

end

local cfg = parseConfig(text)
if cfg then print(cfg.width, cfg.title, cfg.speed) end
@hint
Рядки тексту перебирає `text:gmatch("[^\n]+")`.
@hint
Ключ і значення: `line:match("^(%a+)%s*=%s*(.+)$")`. Коментар під цей шаблон не підійде, і `match` дасть `nil`.
@hint
`tonumber(value) or value` дає число, а якщо не вийшло — початковий рядок.
@solution
local text = [[
# window
width = 800
title = My Game
speed=1.5
]]

local function parseConfig(text)
  local config = {}
  for line in text:gmatch("[^\n]+") do
    local key, value = line:match("^(%a+)%s*=%s*(.+)$")
    if key then
      config[key] = tonumber(value) or value
    end
  end
  return config
end

local cfg = parseConfig(text)
if cfg then print(cfg.width, cfg.title, cfg.speed) end
@tests
> parseConfig(text) => {width = 800, title = "My Game", speed = 1.5}
> parseConfig("# a = 1\nb = 2") => {b = 2}
> parseConfig("") => {}
:::

# errors | Помилки під контролем | error, assert, pcall

Є два способи повідомити, що щось не вдалося.

**Перший:** повернути `nil` і пояснення. Так чинять, коли невдача — звична справа: файлу немає, текст не розпізнано.

```lua
local function findUser(id)
  local users = {[1] = "Леся", [2] = "Іван"}
  if not users[id] then
    return nil, "немає користувача " .. id
  end
  return users[id]
end

local user, err = findUser(7)
if user then
  print(user)
else
  print("Не вийшло: " .. err)
end
```

**Другий:** зупинити програму через `error`. Це для ситуацій, яких не мало статися: хтось викликав функцію неправильно.

```lua err
local function setVolume(v)
  if v < 0 or v > 100 then
    error("гучність має бути від 0 до 100, а не " .. v)
  end
  print("Гучність: " .. v)
end

setVolume(30)
setVolume(500)
print("Сюди програма не дійде")
```

`assert(умова, повідомлення)` робить те саме коротше: якщо умова хибна, викликає помилку, інакше повертає значення.

## pcall: спробувати й не впасти

`pcall` викликає функцію в захищеному режимі. Першим повертає `true` або `false`, далі — результати або помилку:

```lua
local ok, result = pcall(function()
  return 10 + 5
end)
print(ok, result)

local ok, err = pcall(function()
  local t = nil
  return t.name
end)
print(ok, err)

print(pcall(error, "власна помилка"))
print("Програма живе далі")
```

Функцію передаємо **без дужок** виклику: `pcall(f, 1, 2)`, а не `pcall(f(1, 2))`.

> До рядкового повідомлення `error` сам додає місце, наприклад `main:3:`. Якщо воно не потрібне, передай другим аргументом 0: `error("текст", 0)`.

:::quiz
? Що надрукує `print(pcall(tonumber, "кіт"))`?
- false і повідомлення про помилку
+ true і nil
- Лише nil
= `tonumber` не падає на поганому тексті, а просто повертає `nil`. Помилки не було, тому `pcall` каже `true`.
:::

:::task err-div | Обережне ділення | 1
Функція `divide(a, b)` повертає частку. Якщо `b` дорівнює нулю, поверни `nil` та рядок `"ділення на нуль"`.
@start
local function divide(a, b)

end

print(divide(10, 4))
print(divide(1, 0))
@hint
`return nil, "ділення на нуль"`
@solution
local function divide(a, b)
  if b == 0 then
    return nil, "ділення на нуль"
  end
  return a / b
end

print(divide(10, 4))
print(divide(1, 0))
@tests
> divide(10, 4) => 2.5
> divide(0, 5) => 0
> divide(1, 0) => nil, "ділення на нуль"
:::

:::task err-age | Перевірка віку | 1
Функція `checkAge(age)` має викликати помилку через `error` або `assert`:

- якщо `age` не число, з текстом `"вік має бути числом"`;
- якщо число від’ємне, з текстом `"вік не може бути від’ємним"`.

Якщо все гаразд, поверни `age`.
@start
local function checkAge(age)

end

print(checkAge(20))
print(pcall(checkAge, "двадцять"))
print(pcall(checkAge, -5))
@hint
Спершу перевір тип: `type(age) == "number"`. Інакше порівняння рядка з нулем саме спричинить помилку, але з іншим текстом.
@solution
local function checkAge(age)
  assert(type(age) == "number", "вік має бути числом")
  assert(age >= 0, "вік не може бути від’ємним")
  return age
end

print(checkAge(20))
print(pcall(checkAge, "двадцять"))
print(pcall(checkAge, -5))
@tests
> checkAge(20) => 20
> checkAge(0) => 0
__test("Рядок спричиняє потрібну помилку", function()
  local ok, e = pcall(checkAge, "двадцять")
  __ok(not ok, "Помилки не було")
  __ok(tostring(e):find("вік має бути числом", 1, true), "Інший текст: " .. tostring(e))
end)
__test("Від’ємне число спричиняє потрібну помилку", function()
  local ok, e = pcall(checkAge, -5)
  __ok(not ok, "Помилки не було")
  __ok(tostring(e):find("не може бути від", 1, true), "Інший текст: " .. tostring(e))
end)
:::

:::task err-retry | Ще одна спроба | 2
Мережа інколи підводить. Функція `retry(times, fn)` викликає `fn`, а якщо та впала, пробує знову, загалом не більше ніж `times` разів. Поверни результат першого успішного виклику. Якщо всі спроби невдалі, поверни `nil` та останню помилку.
@start
local function retry(times, fn)

end

local n = 0
print(retry(5, function()
  n = n + 1
  if n < 3 then error("немає зв’язку") end
  return "дані з " .. n .. "-ї спроби"
end))
@hint
Усередині циклу: `local ok, result = pcall(fn)`. Якщо `ok`, одразу поверни `result`.
@hint
Останню помилку зберігай у змінній, оголошеній **перед** циклом.
@solution
local function retry(times, fn)
  local lastError
  for _ = 1, times do
    local ok, result = pcall(fn)
    if ok then
      return result
    end
    lastError = result
  end
  return nil, lastError
end

local n = 0
print(retry(5, function()
  n = n + 1
  if n < 3 then error("немає зв’язку") end
  return "дані з " .. n .. "-ї спроби"
end))
@tests
__test("Успіх з третьої спроби", function()
  local n = 0
  __eq(retry(5, function() n = n + 1; if n < 3 then error("x") end; return n end), 3)
end)
__test("Після успіху більше не викликає", function()
  local n = 0
  retry(5, function() n = n + 1; return true end)
  __eq(n, 1)
end)
__test("Усі спроби невдалі → nil та помилка", function()
  local n = 0
  local r, e = retry(3, function() n = n + 1; error("збій " .. n, 0) end)
  __eq(r, nil)
  __eq(e, "збій 3")
  __eq(n, 3)
end)
:::

# meta | Метатаблиці | Навчити таблицю нової поведінки

Якщо додати дві таблиці, буде помилка: Lua не знає, що це означає. **Метатаблиця** пояснює. Це звичайна таблиця з особливими ключами, яку прикріплює `setmetatable`:

```lua
local mt = {
  __add = function(a, b)
    return {uah = a.uah + b.uah}
  end
}

local cash = setmetatable({uah = 100}, mt)
local card = setmetatable({uah = 250}, mt)

print((cash + card).uah)
```

Найуживаніші ключі:

```text
__add __sub __mul __div   + - * /
__eq  __lt  __le          == < <=
__tostring                tostring(x), print(x)
__len                     #x
__call                    x(...)
__index                   читання відсутнього ключа
__newindex                запис нового ключа
```

## Гарний вивід

```lua
local mt = {
  __tostring = function(c)
    return string.format("rgb(%d, %d, %d)", c.r, c.g, c.b)
  end
}
local moon = setmetatable({r = 240, g = 193, b = 75}, mt)
print(moon)
```

## __index: коли ключа немає

Найважливіший метаметод. Це може бути таблиця, де шукати далі, або функція:

```lua
local defaults = {volume = 50, lang = "uk"}
local settings = setmetatable({volume = 80}, {__index = defaults})

print(settings.volume)   -- є своє
print(settings.lang)     -- взято з defaults

local squares = setmetatable({}, {
  __index = function(t, n) return n * n end
})
print(squares[12])
```

На цьому механізмі тримаються класи, які будуть у наступному уроці.

> `rawget(t, key)` читає ключ напряму, оминаючи `__index`. А `rawset(t, key, value)` записує, оминаючи `__newindex`.

:::quiz
? Коли спрацьовує `__index`?
- Під час кожного читання з таблиці
+ Лише коли ключа в таблиці немає
- Під час запису нового ключа
= Якщо ключ є, Lua віддає його значення одразу. За записи нових ключів відповідає `__newindex`.
:::

:::task meta-vector | Вектори | 2
Функція `vec(x, y)` має створювати вектори, які можна додавати (`+`), порівнювати (`==`) та друкувати у вигляді `(3, 4)`.
@start
local mt = {}

local function vec(x, y)
  return setmetatable({x = x, y = y}, mt)
end

-- додай у mt потрібні метаметоди

local a, b = vec(1, 2), vec(3, 4)
print(tostring(a))
-- print(a + b)
@hint
`mt.__add = function(a, b) return vec(a.x + b.x, a.y + b.y) end`. Метаметоди мають бути **нижче** за `vec`, щоб бачити її.
@hint
`__eq` повертає `true`, коли збігаються обидві координати, а `__tostring` — рядок.
@solution
local mt = {}

local function vec(x, y)
  return setmetatable({x = x, y = y}, mt)
end

mt.__add = function(a, b)
  return vec(a.x + b.x, a.y + b.y)
end

mt.__eq = function(a, b)
  return a.x == b.x and a.y == b.y
end

mt.__tostring = function(v)
  return "(" .. v.x .. ", " .. v.y .. ")"
end

local a, b = vec(1, 2), vec(3, 4)
print(tostring(a))
print(a + b)
@tests
> tostring(vec(3, 4)) => "(3, 4)"
> (vec(1, 2) + vec(3, 4)).x => 4
> tostring(vec(1, 2) + vec(3, 4)) => "(4, 6)"
> vec(1, 2) == vec(1, 2) => true
> vec(1, 2) == vec(1, 3) => false
:::

:::task meta-default | Таблиця з нулями | 1
Функція `withDefault(value)` повертає порожню таблицю, у якій будь-який відсутній ключ дає `value`. Тоді лічильник можна писати без `or 0`.
@start
local function withDefault(value)

end

local count = withDefault(0)
if count then
  for ch in ("banana"):gmatch(".") do
    count[ch] = count[ch] + 1
  end
  print(count.a, count.b, count.z)   -- 3 1 0
end
@hint
Тут `__index` має бути функцією, що завжди повертає `value`.
@solution
local function withDefault(value)
  return setmetatable({}, {
    __index = function() return value end
  })
end

local count = withDefault(0)
if count then
  for ch in ("banana"):gmatch(".") do
    count[ch] = count[ch] + 1
  end
  print(count.a, count.b, count.z)   -- 3 1 0
end
@tests
> withDefault(0).anything => 0
> withDefault("-")[42] => "-"
__test("Записані значення зберігаються", function()
  local t = withDefault(0)
  t.x = 5
  __eq(t.x, 5)
  __eq(t.y, 0)
end)
:::

:::task meta-readonly | Лише для читання | 3
Функція `readonly(t)` повертає обгортку: читати через неї можна, а спроба щось записати (і новий ключ, і наявний) дає помилку `"таблиця лише для читання"`.
@start
local function readonly(t)

end

local config = readonly({host = "localhost", port = 8080})
if config then
  print(config.host)
  print(pcall(function() config.port = 1 end))
end
@hint
`__newindex` спрацьовує лише для **відсутніх** ключів. Отже, обгортка має бути порожньою таблицею.
@hint
Читання порожня обгортка переадресує через `__index = t`.
@solution
local function readonly(t)
  return setmetatable({}, {
    __index = t,
    __newindex = function()
      error("таблиця лише для читання", 2)
    end
  })
end

local config = readonly({host = "localhost", port = 8080})
if config then
  print(config.host)
  print(pcall(function() config.port = 1 end))
end
@tests
> readonly({a = 1}).a => 1
__test("Новий ключ записати не можна", function()
  local r = readonly({a = 1})
  local ok, e = pcall(function() r.b = 2 end)
  __ok(not ok, "Запис вдався")
  __ok(tostring(e):find("лише для читання", 1, true), "Інший текст: " .. tostring(e))
end)
__test("Наявний ключ змінити не можна", function()
  local r = readonly({a = 1})
  __ok(not pcall(function() r.a = 2 end), "Запис вдався")
  __eq(r.a, 1)
end)
:::

# oop | Об’єкти та класи | self, конструктор і наслідування

Об’єкт — це таблиця з даними й функціями. Двокрапка додає до виклику сам об’єкт першим аргументом, усередині він зветься `self`:

```lua
local lamp = {on = false}

function lamp:toggle()        -- те саме, що function lamp.toggle(self)
  self.on = not self.on
end

lamp:toggle()                 -- те саме, що lamp.toggle(lamp)
print(lamp.on)
```

## Клас

Щоб мати багато схожих об’єктів, методи кладуть в одну таблицю, а об’єкти шукають їх там через `__index`:

```lua
local Hero = {}
Hero.__index = Hero

function Hero.new(name, hp)
  local self = setmetatable({}, Hero)
  self.name = name
  self.hp = hp or 100
  return self
end

function Hero:hit(damage)
  self.hp = math.max(0, self.hp - damage)
end

function Hero:isAlive()
  return self.hp > 0
end

local h = Hero.new("Мавка")
h:hit(30)
print(h.name, h.hp, h:isAlive())
```

Що відбувається під час `h:hit(30)`: у самому `h` поля `hit` немає, тож Lua йде в метатаблицю `Hero`, бере її `__index` (це знову `Hero`) і знаходить метод там.

## Наслідування

Таблиця-нащадок шукає відсутні методи в батька:

```lua
local Animal = {}
Animal.__index = Animal

function Animal.new(name)
  return setmetatable({name = name}, Animal)
end
function Animal:voice() return "..." end
function Animal:talk() return self.name .. " каже: " .. self:voice() end

local Cat = setmetatable({}, {__index = Animal})
Cat.__index = Cat

function Cat.new(name)
  local self = Animal.new(name)
  return setmetatable(self, Cat)
end
function Cat:voice() return "няв" end   -- перевизначили

print(Animal.new("Хтось"):talk())
print(Cat.new("Мурка"):talk())          -- talk від Animal, voice від Cat
```

> Найчастіша помилка: крапка замість двокрапки. `h.hit(30)` передасть 30 у `self`, і програма впаде з `attempt to index a number value (local 'self')`.

:::quiz
? `function Dog:bark(n)` — скільки параметрів насправді має ця функція?
- 1
+ 2
- 0
= Двокрапка додає прихований перший параметр `self`. Повна форма: `function Dog.bark(self, n)`.
:::

:::task oop-stack | Стек | 2
Стек — це стос тарілок: останню покладену беруть першою. Допиши клас:

- `Stack.new()` створює порожній стек;
- `s:push(x)` кладе нагору;
- `s:pop()` знімає верхній елемент і повертає його (`nil`, якщо порожньо);
- `s:size()` повертає кількість.
@start
local Stack = {}
Stack.__index = Stack

function Stack.new()

end

-- додай push, pop і size

local s = Stack.new()
if s then
  s:push("a")
  s:push("b")
  print(s:pop(), s:size())
end
@hint
Усередині об’єкта тримай список: `setmetatable({items = {}}, Stack)`.
@hint
`table.remove(self.items)` знімає останній елемент і повертає його, а з порожнього списку повертає `nil`.
@solution
local Stack = {}
Stack.__index = Stack

function Stack.new()
  return setmetatable({items = {}}, Stack)
end

function Stack:push(x)
  self.items[#self.items + 1] = x
end

function Stack:pop()
  return table.remove(self.items)
end

function Stack:size()
  return #self.items
end

local s = Stack.new()
if s then
  s:push("a")
  s:push("b")
  print(s:pop(), s:size())
end
@tests
__test("Останній прийшов — перший пішов", function()
  local s = Stack.new()
  s:push(1) s:push(2) s:push(3)
  __eq(s:pop(), 3)
  __eq(s:pop(), 2)
end)
__test("size рахує елементи", function()
  local s = Stack.new()
  __eq(s:size(), 0)
  s:push("x")
  __eq(s:size(), 1)
end)
__test("pop з порожнього → nil", function() __eq(Stack.new():pop(), nil) end)
__test("Стеки незалежні", function()
  local a, b = Stack.new(), Stack.new()
  a:push(1)
  __eq(b:size(), 0)
end)
:::

:::task oop-account | Рахунок із кредитом | 3
Клас `Account` уже готовий. Створи нащадка `CreditAccount`:

- `CreditAccount.new(owner, limit)` — рахунок з кредитним лімітом;
- `withdraw` дозволяє піти в мінус, але не далі ніж на `limit`. Якщо грошей не вистачає навіть з лімітом, повертає `false`, інакше знімає й повертає `true`.

`deposit` перевизначати не треба, він має успадкуватися.
@start
local Account = {}
Account.__index = Account

function Account.new(owner)
  return setmetatable({owner = owner, balance = 0}, Account)
end

function Account:deposit(x)
  self.balance = self.balance + x
end

function Account:withdraw(x)
  if x > self.balance then return false end
  self.balance = self.balance - x
  return true
end

local CreditAccount = {}
-- твій код

if CreditAccount.new then
  local acc = CreditAccount.new("Ніна", 500)
  acc:deposit(100)
  print(acc:withdraw(400), acc.balance)   -- true  -300
end
@hint
Зв’яжи класи: `setmetatable(CreditAccount, {__index = Account})`, а потім `CreditAccount.__index = CreditAccount`.
@hint
У конструкторі створи об’єкт через `Account.new(owner)`, додай `limit` і заміни метатаблицю на `CreditAccount`.
@hint
Зняти можна, якщо `x <= self.balance + self.limit`.
@solution
local Account = {}
Account.__index = Account

function Account.new(owner)
  return setmetatable({owner = owner, balance = 0}, Account)
end

function Account:deposit(x)
  self.balance = self.balance + x
end

function Account:withdraw(x)
  if x > self.balance then return false end
  self.balance = self.balance - x
  return true
end

local CreditAccount = setmetatable({}, {__index = Account})
CreditAccount.__index = CreditAccount

function CreditAccount.new(owner, limit)
  local self = Account.new(owner)
  self.limit = limit
  return setmetatable(self, CreditAccount)
end

function CreditAccount:withdraw(x)
  if x > self.balance + self.limit then return false end
  self.balance = self.balance - x
  return true
end

if CreditAccount.new then
  local acc = CreditAccount.new("Ніна", 500)
  acc:deposit(100)
  print(acc:withdraw(400), acc.balance)   -- true  -300
end
@tests
__test("Успадковує deposit та owner", function()
  local a = CreditAccount.new("Ніна", 500)
  a:deposit(100)
  __eq(a.balance, 100)
  __eq(a.owner, "Ніна")
end)
__test("Дозволяє мінус у межах ліміту", function()
  local a = CreditAccount.new("Ніна", 500)
  __eq(a:withdraw(500), true)
  __eq(a.balance, -500)
end)
__test("Понад ліміт не дає", function()
  local a = CreditAccount.new("Ніна", 500)
  __eq(a:withdraw(501), false)
  __eq(a.balance, 0)
end)
__test("deposit не продубльовано", function()
  __eq(rawget(CreditAccount, "deposit"), nil)
end)
__test("Звичайний рахунок працює як раніше", function()
  local a = Account.new("Юрко")
  __eq(a:withdraw(1), false)
end)
:::

# coroutines | Корутини | Функції, які вміють ставати на паузу

Звичайна функція працює від початку до кінця. Корутина може зупинитися на `yield`, віддати значення, а потім продовжити з того самого місця:

```lua
local co = coroutine.create(function()
  print("крок 1")
  coroutine.yield()
  print("крок 2")
  coroutine.yield()
  print("крок 3")
end)

coroutine.resume(co)
print("-- тут можна зайнятися іншим")
coroutine.resume(co)
print("стан:", coroutine.status(co))
coroutine.resume(co)
print("стан:", coroutine.status(co))
```

## Обмін значеннями

`yield(x)` віддає `x` назовні, його повертає `resume`. А те, що передали в наступний `resume`, поверне сам `yield`:

```lua
local co = coroutine.create(function(a)
  local b = coroutine.yield(a * 2)
  local c = coroutine.yield(a + b)
  return "усе: " .. a + b + c
end)

print(coroutine.resume(co, 10))   -- true  20
print(coroutine.resume(co, 5))    -- true  15
print(coroutine.resume(co, 1))    -- true  усе: 16
print(coroutine.resume(co))       -- false: корутина вже завершилась
```

## Генератори

`coroutine.wrap` повертає функцію, яку одразу можна поставити у `for`. Ітератор виходить простіший, ніж із замиканням: пишеш звичайний цикл і робиш `yield`.

```lua
local function evens(limit)
  return coroutine.wrap(function()
    for i = 2, limit, 2 do
      coroutine.yield(i)
    end
  end)
end

for n in evens(8) do print(n) end
```

## Де це потрібно

В іграх корутинами пишуть сценарії: «підійди, зачекай, скажи репліку», не блокуючи решту гри. Корутини не працюють одночасно: у кожен момент виконується одна, і вона сама вирішує, коли поступитися.

:::quiz
? Що станеться, якщо викликати `resume` для завершеної корутини?
- Вона почнеться спочатку
- Програма впаде
+ Поверне false і повідомлення
= `resume`, як і `pcall`, не кидає помилок, а повертає `false, "cannot resume dead coroutine"`. А от функція від `wrap` помилку кине.
:::

:::task co-fib | Числа Фібоначчі | 2
Функція `fib(n)` повертає генератор перших `n` чисел Фібоначчі. Починаємо з 1, 1, а кожне наступне — сума двох попередніх.
@start
local function fib(n)
  return coroutine.wrap(function()

  end)
end

for x in fib(8) do print(x) end
@hint
Тримай дві змінні: `local a, b = 1, 1`. На кожному кроці віддай `a`, потім `a, b = b, a + b`.
@solution
local function fib(n)
  return coroutine.wrap(function()
    local a, b = 1, 1
    for _ = 1, n do
      coroutine.yield(a)
      a, b = b, a + b
    end
  end)
end

for x in fib(8) do print(x) end
@tests
__test("fib(8) → 1 1 2 3 5 8 13 21", function()
  local t = {}
  for x in fib(8) do t[#t + 1] = x end
  __eq(t, {1, 1, 2, 3, 5, 8, 13, 21})
end)
__test("fib(1) → 1", function()
  local t = {}
  for x in fib(1) do t[#t + 1] = x end
  __eq(t, {1})
end)
:::

:::task co-scheduler | Планувальник | 3
Кілька завдань мають виконуватися по черзі, маленькими кроками. Функція `runAll(tasks)` отримує список **функцій**, кожна з яких робить `coroutine.yield()` між кроками. Виконуй їх по колу: крок першої, крок другої, …, знову крок першої, доки всі не завершаться.
@start
local function job(name, steps)
  return function()
    for i = 1, steps do
      print(name .. i)
      coroutine.yield()
    end
  end
end

local function runAll(tasks)

end

runAll({job("A", 3), job("B", 1), job("C", 2)})
@hint
Спершу перетвори кожну функцію на корутину та склади в новий список.
@hint
Зовнішній цикл триває, доки `#list > 0`. У внутрішньому роби `resume`, а якщо `coroutine.status(co) == "dead"`, вилучай корутину зі списку.
@hint
Після вилучення елемента решта зсувається, тож номер `i` збільшуй лише тоді, коли нічого не вилучено.
@solution
local function job(name, steps)
  return function()
    for i = 1, steps do
      print(name .. i)
      coroutine.yield()
    end
  end
end

local function runAll(tasks)
  local list = {}
  for i, fn in ipairs(tasks) do
    list[i] = coroutine.create(fn)
  end

  while #list > 0 do
    local i = 1
    while i <= #list do
      coroutine.resume(list[i])
      if coroutine.status(list[i]) == "dead" then
        table.remove(list, i)
      else
        i = i + 1
      end
    end
  end
end

runAll({job("A", 3), job("B", 1), job("C", 2)})
@tests
>out "A1\nB1\nC1\nA2\nC2\nA3"
__test("Кожна функція доходить до кінця", function()
  local done = 0
  local function t() coroutine.yield() done = done + 1 end
  runAll({t, t, t})
  __eq(done, 3)
end)
__test("Порожній список не зависає", function() runAll({}) end)
:::

# modules | Модулі | require і поділ на файли

Коли програма росте, її ділять на файли. Модуль — це файл, який створює таблицю, наповнює її функціями й повертає:

```text
-- файл greeting.lua
local M = {}

local prefix = "Вітаю, "      -- видно лише всередині файлу

function M.hello(name)
  return prefix .. name
end

return M
```

А в головному файлі його підключає `require`. Ім’я пишемо без `.lua`:

```text
local greeting = require("greeting")
print(greeting.hello("світе"))
```

У браузері окремих файлів немає, але `require` спершу зазирає в таблицю `package.preload`. Покладемо модуль туди й отримаємо справжню поведінку:

```lua
package.preload["greeting"] = function()
  print("(модуль завантажується)")
  local M = {}
  local prefix = "Вітаю, "

  function M.hello(name)
    return prefix .. name
  end

  return M
end

local greeting = require("greeting")
print(greeting.hello("світе"))

local again = require("greeting")   -- вдруге код не виконується
print(greeting == again)
```

Модуль виконується **один раз**, далі `require` віддає збережений результат. Тому всі частини програми бачать ту саму таблицю.

## Хороший тон

- Усе всередині модуля оголошуй через `local`, назовні віддавай лише таблицю.
- Не змінюй глобальні змінні: інший файл може на них покладатися.
- `return` має стояти в самому кінці файлу.

> Lua встановлюється з [lua.org](https://www.lua.org/download.html) або з менеджера пакетів системи. Далі запускай файли командою `lua main.lua`. Готові модулі шукають у [LuaRocks](https://luarocks.org).

:::quiz
? Модуль підключили через `require` у трьох файлах. Скільки разів виконається його код?
+ Один
- Три
- Жодного, доки не викличуть функцію
= Результат зберігається в `package.loaded`, і наступні `require` просто повертають його.
:::

:::task mod-temp | Модуль температур | 2
Уяви, що в редакторі файл `temperature.lua`. Зроби з нього модуль із двома функціями:

- `toF(c)` — з Цельсія у Фаренгейти: `c * 9 / 5 + 32`;
- `toC(f)` — навпаки: `(f - 32) * 5 / 9`.

Перевірка підключить його через `require("temperature")`. Глобальних змінних лишитися не повинно.
@start
-- файл temperature.lua

function toF(c)
  return c * 9 / 5 + 32
end
@hint
Почни з `local M = {}` і закінчи `return M`.
@hint
Функції оголошуй як `function M.toF(c)`.
@solution
-- файл temperature.lua
local M = {}

function M.toF(c)
  return c * 9 / 5 + 32
end

function M.toC(f)
  return (f - 32) * 5 / 9
end

return M
@tests
--!module temperature
__test("require повертає таблицю", function() __eq(type(require("temperature")), "table") end)
> require("temperature").toF(100) => 212
> require("temperature").toC(32) => 0
> require("temperature").toC(212) => 100
__test("Немає глобальних toF і toC", function()
  __ok(rawget(_G, "toF") == nil and rawget(_G, "toC") == nil, "Функції мають бути полями M")
end)
:::
