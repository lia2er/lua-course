=== Керування програмою

# functions | Функції | Параметри, return, кілька результатів

Функція — це фрагмент коду з іменем. Пишемо один раз, викликаємо скільки треба:

```lua
local function double(x)
  return x * 2
end

print(double(4))
print(double(double(4)))
```

`x` — **параметр**: під час виклику він отримує передане значення. `return` віддає результат і завершує функцію.

> `print` показує значення людині, `return` передає його далі в програму. Від цього уроку перевірка сама викликає твою функцію й дивиться, що вона **повернула**, тож `print` замість `return` не зарахується.

## Кілька результатів

```lua
local function split(sum, people)
  return sum // people, sum % people
end

local each, rest = split(1000, 3)
print("по " .. each .. ", лишок " .. rest)
```

## Необов’язкові параметри

Непередане значення дорівнює `nil`. Запасний варіант задають через `or`:

```lua
local function greet(name, sign)
  name = name or "незнайомцю"
  sign = sign or "."
  return "Вітаю, " .. name .. sign
end

print(greet("Соломіє", "!"))
print(greet("Соломіє"))
print(greet())
```

## Що видно зсередини

Локальна змінна існує лише у своєму блоці, від місця створення до `end`. Функція бачить усе, що оголошено **вище** за неї:

```lua
local rate = 41.5

local function toUah(usd)
  local result = usd * rate   -- rate видно
  return result
end

print(toUah(10))
print(result)                 -- а result тут уже немає
```

:::quiz
? Функція не має `return`. Що буде в `x` після `local x = f()`?
- 0
- Порожній рядок
+ nil
= Без `return` функція не повертає нічого, тож змінна отримує `nil`.
:::

:::task fn-circle | Площа круга | 1
Функція `circleArea(r)` повертає площу круга: π · r². Число π є в `math.pi`.
@start
local function circleArea(r)
  -- твій код
end

print(circleArea(1))
print(circleArea(10))
@hint
Квадрат: `r * r` або `r ^ 2`.
@solution
local function circleArea(r)
  return math.pi * r ^ 2
end

print(circleArea(1))
print(circleArea(10))
@tests
> circleArea(1) => math.pi
> circleArea(0) => 0
__test("circleArea(10) ≈ 314.16", function() __near(circleArea(10), 314.15926535, 1e-6) end)
:::

:::task fn-time | Тривалість фільму | 1
Функція `toTime(minutes)` повертає **два** числа: години й хвилини. Наприклад, `toTime(135)` дає `2, 15`.
@start
local function toTime(minutes)

end

print(toTime(135))
@hint
Результати в `return` розділяємо комою.
@solution
local function toTime(minutes)
  return minutes // 60, minutes % 60
end

print(toTime(135))
@tests
> toTime(135) => 2, 15
> toTime(60) => 1, 0
> toTime(45) => 0, 45
:::

:::task fn-bill | Рахунок у кафе | 2
Функція `share(total, people, tip)` повертає, скільки платить кожен. `tip` — чайові у відсотках. Якщо їх не передали, це 10. Якщо не передали `people`, людина одна.

Приклад: `share(1000, 4, 20)` → 300.
@start
local function share(total, people, tip)

end

print(share(1000, 4, 20))
print(share(1000, 4))
print(share(500))
@hint
Почни з запасних значень: `people = people or 1`.
@hint
Сума з чайовими: `total * (100 + tip) / 100`.
@solution
local function share(total, people, tip)
  people = people or 1
  tip = tip or 10
  return total * (100 + tip) / 100 / people
end

print(share(1000, 4, 20))
print(share(1000, 4))
print(share(500))
@tests
> share(1000, 4, 20) => 300
> share(1000, 4) => 275
> share(500) => 550
> share(500, 2, 0) => 250
:::

# if | Умови | if, порівняння та логіка

```lua
local battery = 18

if battery > 50 then
  print("Усе гаразд")
elseif battery > 20 then
  print("Варто зарядити")
else
  print("Режим економії")
end
```

Lua йде згори вниз і виконує лише **першу** гілку, умова якої справдилась. `elseif` пишеться одним словом, `end` на всю конструкцію один.

## Порівняння

`==` рівні, `~=` не рівні, `<`, `>`, `<=`, `>=`. Зверни увагу: `=` присвоює, а `==` порівнює.

```lua
print(7 == 7.0)
print("7" == 7)       -- текст і число ніколи не рівні
print(7 ~= 8)
print("Lua" < "Луа")  -- рядки порівнюються посимвольно
```

## and, or, not

```lua
local age, withParent = 14, true

print(age >= 16 or withParent)
print(age >= 16 and withParent)
print(not withParent)
```

## Що вважається хибним

Лише `nil` та `false`. Нуль і порожній рядок — істина, на відміну від багатьох інших мов.

```lua
if 0 then print("0 проходить") end
if "" then print("порожній рядок проходить") end
if nil then print("цього ти не побачиш") end
```

## and та or повертають значення

`or` віддає перше істинне значення, тому й працює як «запасний варіант». А разом вони заміняють короткий `if`:

```lua
local lives = 0
print(lives > 0 and "граємо" or "кінець гри")
```

> Прийом `умова and A or B` підводить, коли `A` — це `false` або `nil`. Тоді пиши повний `if`.

:::quiz
? Чому дорівнює `nil or false or 0 or 5`?
- nil
- false
+ 0
- 5
= `or` шукає перше істинне значення. `nil` і `false` хибні, а `0` у Lua істинний.
:::

:::task if-ticket | Ціна квитка | 1
Функція `ticket(age)` повертає ціну квитка в музей:

- до 6 років — 0
- від 6 до 17 — 60
- від 18 до 59 — 120
- від 60 — 80
@start
local function ticket(age)

end

print(ticket(5), ticket(6), ticket(30), ticket(60))
@hint
Перевіряй межі по черзі: `if age < 6 then ... elseif age < 18 then ...`. У другій гілці вже відомо, що вік не менший за 6.
@solution
local function ticket(age)
  if age < 6 then
    return 0
  elseif age < 18 then
    return 60
  elseif age < 60 then
    return 120
  else
    return 80
  end
end

print(ticket(5), ticket(6), ticket(30), ticket(60))
@tests
> ticket(5) => 0
> ticket(6) => 60
> ticket(17) => 60
> ticket(18) => 120
> ticket(59) => 120
> ticket(60) => 80
:::

:::task if-triangle | Чи існує трикутник | 1
З трьох відрізків можна скласти трикутник, якщо кожен коротший за суму двох інших. Функція `isTriangle(a, b, c)` повертає `true` або `false`.
@start
local function isTriangle(a, b, c)

end

print(isTriangle(3, 4, 5))
print(isTriangle(1, 2, 10))
@hint
Потрібні три порівняння, з’єднані через `and`.
@hint
`if` зайвий: порівняння вже дає `true` або `false`, його можна одразу повернути.
@solution
local function isTriangle(a, b, c)
  return a < b + c and b < a + c and c < a + b
end

print(isTriangle(3, 4, 5))
print(isTriangle(1, 2, 10))
@tests
> isTriangle(3, 4, 5) => true
> isTriangle(1, 2, 10) => false
> isTriangle(10, 1, 2) => false
> isTriangle(1, 10, 2) => false
> isTriangle(1, 2, 3) => false
:::

:::task if-rps | Камінь, ножиці, папір | 2
Функція `winner(a, b)` отримує ходи двох гравців (`"камінь"`, `"ножиці"`, `"папір"`) і повертає `"перший"`, `"другий"` або `"нічия"`.
@start
local function winner(a, b)

end

print(winner("камінь", "ножиці"))
print(winner("камінь", "папір"))
print(winner("папір", "папір"))
@hint
Спершу відкинь нічию: `if a == b then return "нічия" end`.
@hint
Перший виграє лише в трьох випадках. Перелічи їх через `or`, у решті виграє другий.
@solution
local function winner(a, b)
  if a == b then
    return "нічия"
  end
  if (a == "камінь" and b == "ножиці")
    or (a == "ножиці" and b == "папір")
    or (a == "папір" and b == "камінь") then
    return "перший"
  end
  return "другий"
end

print(winner("камінь", "ножиці"))
print(winner("камінь", "папір"))
print(winner("папір", "папір"))
@tests
> winner("камінь", "ножиці") => "перший"
> winner("ножиці", "папір") => "перший"
> winner("папір", "камінь") => "перший"
> winner("ножиці", "камінь") => "другий"
> winner("папір", "ножиці") => "другий"
> winner("камінь", "папір") => "другий"
> winner("папір", "папір") => "нічия"
:::

# loops | Цикли | for, while, repeat, break і goto

`for` рахує від першого числа до другого, обидва включно:

```lua
for i = 1, 4 do
  print(i .. " у квадраті — " .. i * i)
end

for i = 3, 1, -1 do   -- третє число задає крок
  print(i .. "...")
end
```

Змінна `i` існує лише всередині циклу.

## while та repeat

Коли кількість повторень наперед невідома, потрібна умова:

```lua
-- скільки разів можна поділити навпіл
local n, steps = 1000, 0
while n > 1 do
  n = n // 2
  steps = steps + 1
end
print(steps)

-- кидаємо кубик, доки не випаде 6
local rolls, dice = 0, nil
repeat
  dice = math.random(1, 6)
  rolls = rolls + 1
until dice == 6
print("Шістка з кидка № " .. rolls)
```

`while` перевіряє умову **до** кожного кроку. `repeat` — **після**, тому виконається щонайменше раз. І ще: `while` триває, доки умова істинна, а `repeat` — доки вона не стане істинною.

> Забудеш змінити `n`, і цикл не закінчиться ніколи. Тут це не страшно: курс зупинить таку програму через кілька секунд.

## Вийти або пропустити крок

`break` перериває цикл. Слова `continue` в Lua немає, замість нього ставлять мітку в кінці тіла й переходять до неї через `goto`:

```lua
for i = 1, 20 do
  if i % 3 ~= 0 then goto continue end
  if i > 12 then break end
  print(i)
  ::continue::
end
```

## Накопичувач

Більшість циклів будується однаково: змінна перед циклом, оновлення всередині, результат після.

```lua
local sum = 0
for i = 1, 100 do
  sum = sum + i
end
print(sum)
```

:::quiz
? Скільки рядків виведе `for i = 10, 1 do print(i) end`?
- 10
+ Жодного
- Нескінченно багато
= Крок за замовчуванням +1, а 10 вже більше за 1. Для зворотного відліку потрібне третє число: `for i = 10, 1, -1`.
:::

:::task loop-stairs | Сходи | 1
Функція `stairs(n)` **друкує** сходи з `n` рядків. Для `stairs(4)`:

```text
#
##
###
####
```
@start
local function stairs(n)

end

stairs(4)
@hint
На кроці `i` потрібно вивести рядок з `i` ґраток. Згадай `rep`.
@solution
local function stairs(n)
  for i = 1, n do
    print(("#"):rep(i))
  end
end

stairs(4)
@tests
>out "#\n##\n###\n####"
:::

:::task loop-factorial | Факторіал | 1
Факторіал числа `n` — це добуток усіх цілих від 1 до `n`. Для 5: 1 · 2 · 3 · 4 · 5 = 120. Факторіал нуля дорівнює 1.
@start
local function factorial(n)

end

print(factorial(5))
@hint
Накопичувач для добутку починається з 1, а не з 0.
@solution
local function factorial(n)
  local result = 1
  for i = 2, n do
    result = result * i
  end
  return result
end

print(factorial(5))
@tests
> factorial(5) => 120
> factorial(1) => 1
> factorial(0) => 1
> factorial(12) => 479001600
:::

:::task loop-deposit | Депозит | 2
На рахунку `start` гривень, щороку сума зростає на `percent` відсотків. Функція `years(start, percent, goal)` повертає, за скільки повних років набереться щонайменше `goal`.

Приклад: 1000 під 10% → 1100 → 1210. Отже, `years(1000, 10, 1200)` дорівнює 2.
@start
local function years(start, percent, goal)

end

print(years(1000, 10, 1200))
@hint
Кількість років невідома, тож бери `while start < goal do`.
@hint
Один рік: `start = start * (1 + percent / 100)`.
@solution
local function years(start, percent, goal)
  local count = 0
  while start < goal do
    start = start * (1 + percent / 100)
    count = count + 1
  end
  return count
end

print(years(1000, 10, 1200))
@tests
> years(1000, 10, 1200) => 2
> years(1000, 10, 1000) => 0
> years(500, 100, 4000) => 3
> years(1000, 5, 2000) => 15
:::

:::task loop-prime | Просте число | 2
Просте число ділиться лише на 1 і на себе. Найменше просте — 2. Функція `isPrime(n)` повертає `true` або `false`.
@start
local function isPrime(n)

end

for i = 1, 20 do
  if isPrime(i) then print(i) end
end
@hint
Числа менші за 2 простими не є. Їх можна відсіяти на початку.
@hint
Перебирай дільники від 2 до `n - 1`. Знайшовся такий, що `n % i == 0`, — одразу `return false`.
@hint
`return true` має стояти **після** циклу, а не в `else` всередині нього.
@solution
local function isPrime(n)
  if n < 2 then return false end
  for i = 2, math.floor(math.sqrt(n)) do
    if n % i == 0 then return false end
  end
  return true
end

for i = 1, 20 do
  if isPrime(i) then print(i) end
end
@tests
> isPrime(2) => true
> isPrime(1) => false
> isPrime(0) => false
> isPrime(9) => false
> isPrime(25) => false
> isPrime(97) => true
> isPrime(7919) => true
:::
