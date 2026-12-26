-- Виконується перед кодом учня: перехоплює вивід, запускає програму й тести.
local host, code, tests = __host, __code, __tests
-- без цього повторний запуск у ту саму секунду дає ті самі «випадкові» числа
math.randomseed(__seed)
__host, __code, __tests, __seed = nil, nil, nil, nil

local tostring, type, pcall, xpcall, error, load = tostring, type, pcall, xpcall, error, load
local pairs, ipairs, select, next = pairs, ipairs, select, next
local getmetatable, setmetatable, rawequal = getmetatable, setmetatable, rawequal
local concat, sort, pack, unpack = table.concat, table.sort, table.pack, table.unpack
local mathtype, preload = math.type, package.preload
local sfind, sformat, sgsub, smatch, srep = string.find, string.format, string.gsub, string.match, string.rep

-- ---------- вивід ----------

local captured, capturedSize, frozen, output = {}, 0, false, ""

local function emit(s)
  if frozen then return end
  if capturedSize < 200000 then
    captured[#captured + 1] = s
    capturedSize = capturedSize + #s
  end
  host("out", s)
end

function print(...)
  local t = pack(...)
  for i = 1, t.n do t[i] = tostring(t[i]) end
  emit(concat(t, "\t", 1, t.n) .. "\n")
end

local stdout = {}
local function write(...)
  for i = 1, select("#", ...) do
    local v = select(i, ...)
    if type(v) ~= "string" and type(v) ~= "number" then
      error(sformat("bad argument #%d to 'write' (string expected, got %s)", i, type(v)), 3)
    end
    emit(tostring(v))
  end
  return stdout
end
function stdout:write(...) return write(...) end
function stdout:flush() return self end
function stdout:setvbuf() return true end
io.stdout = stdout
io.write = function(...) return write(...) end
io.read = function()
  error("io.read тут не працює: програма в браузері не може чекати на ввід. Задай значення змінною", 2)
end
os.exit = function() error("os.exit тут не працює", 2) end

-- ---------- форматування значень для повідомлень ----------

local function fmt(v, depth)
  depth = depth or 0
  local tv = type(v)
  if tv == "string" then
    v = sgsub(v, '[\\"]', "\\%0")
    v = sgsub(v, "\n", "\\n")
    v = sgsub(v, "\t", "\\t")
    return '"' .. v .. '"'
  elseif tv ~= "table" then
    return tostring(v)
  end
  local mt = getmetatable(v)
  if type(mt) == "table" and mt.__tostring then return tostring(v) end
  if depth > 4 then return "{…}" end
  local parts, n = {}, 0
  while rawget(v, n + 1) ~= nil do
    n = n + 1
    if n <= 30 then parts[n] = fmt(v[n], depth + 1) end
  end
  if n > 30 then parts[#parts + 1] = "…" end
  local keys = {}
  for k in next, v do
    if not (mathtype(k) == "integer" and k >= 1 and k <= n) then keys[#keys + 1] = k end
  end
  sort(keys, function(a, b)
    if type(a) == type(b) and (type(a) == "string" or type(a) == "number") then return a < b end
    return type(a) < type(b)
  end)
  for _, k in ipairs(keys) do
    local ks
    if type(k) == "string" and smatch(k, "^[%a_][%w_]*$") then ks = k
    else ks = "[" .. fmt(k, depth + 1) .. "]" end
    parts[#parts + 1] = ks .. " = " .. fmt(rawget(v, k), depth + 1)
  end
  return "{" .. concat(parts, ", ") .. "}"
end

local function same(a, b, depth)
  depth = depth or 0
  if rawequal(a, b) or a == b then return true end
  if type(a) ~= "table" or type(b) ~= "table" or depth > 20 then return false end
  for k, v in next, a do
    if not same(v, rawget(b, k), depth + 1) then return false end
  end
  for k in next, b do
    if rawget(a, k) == nil then return false end
  end
  return true
end

-- ---------- перевірки ----------

local Failure = {}
local function fail(msg) error(setmetatable({msg = msg}, Failure), 0) end

local function errText(e)
  if type(e) == "string" then return e end
  local mt = getmetatable(e)
  if type(mt) == "table" and mt.__tostring then return tostring(e) end
  return "(помилка зі значенням типу " .. type(e) .. ")"
end

function __test(name, fn)
  local ok, e = pcall(fn)
  if ok then
    host("test", name, true, "")
  elseif type(e) == "table" and rawequal(getmetatable(e), Failure) then
    host("test", name, false, e.msg)
  else
    host("testerr", name, false, errText(e))
  end
end

function __ok(cond, msg)
  if not cond then fail(msg or "Умова не виконана") end
end

function __eq(got, want)
  if not same(got, want) then
    fail("Очікувалось " .. fmt(want) .. ", а вийшло " .. fmt(got))
  end
end

function __near(got, want, eps)
  if type(got) ~= "number" or math.abs(got - want) > eps then
    fail("Очікувалось приблизно " .. fmt(want) .. ", а вийшло " .. fmt(got))
  end
end

local function list(t, n)
  local parts = {}
  for i = 1, n do parts[i] = fmt(t[i]) end
  return concat(parts, ", ")
end

-- порівнює виклик з очікуваним набором значень
function __case(name, fgot, fwant)
  __test(name, function()
    local got, want = pack(fgot()), pack(fwant())
    local n = want.n
    local good = n == 1 or got.n <= n
    for i = 1, n do
      if not same(got[i], want[i]) then good = false end
    end
    if not good then
      local shown = n == 1 and 1 or math.max(got.n, 1)
      fail("Очікувалось " .. list(want, n) .. ", а вийшло " .. list(got, shown))
    end
  end)
end

local function tidy(s)
  s = sgsub(s, "\r", "")
  s = sgsub(s, "[ \t]+\n", "\n")
  s = sgsub(s, "%s+$", "")
  return s
end

function __out() return output end

function __outcase(want)
  __test("Консоль збігається зі зразком", function()
    if output == want then return end
    if output == "" then fail("Програма нічого не вивела") end
    local function lines(s)
      local t = {}
      for l in string.gmatch(s .. "\n", "(.-)\n") do t[#t + 1] = l end
      return t
    end
    local g, w = lines(output), lines(want)
    for i = 1, math.max(#g, #w) do
      if g[i] ~= w[i] then
        if not g[i] then fail("Бракує рядка " .. i .. ": " .. fmt(w[i])) end
        if not w[i] then fail("Зайвий рядок " .. i .. ": " .. fmt(g[i])) end
        fail("Рядок " .. i .. ": очікувалось " .. fmt(w[i]) .. ", а вийшло " .. fmt(g[i]))
      end
    end
  end)
end

__src = code

function __begin()
  frozen = true
  output = tidy(concat(captured))
end

-- ---------- запуск ----------

local fn, err = load(code, "=main", "t")
if not fn then
  host("error", "syntax", err)
  return
end

local module = tests and smatch(tests, "^%s*%-%-!module (%w+)")

if tests and module then
  preload[module] = fn
  __begin()
  local tfn, terr = load(tests, "=tests", "t")
  if not tfn then host("error", "internal", terr) return end
  fn = tfn
elseif tests then
  -- тести дописуються до коду учня, щоб бачити його локальні змінні
  local full, ferr = load(code .. "\n__begin()\n" .. tests, "=main", "t")
  if not full then
    host("error", "append", ferr)
    return
  end
  fn = full
end

local ok, e = xpcall(fn, errText)
if not ok then host("error", "runtime", e) end
