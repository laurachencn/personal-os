// 数据层单元测试：不依赖微信运行时，用内存对象模拟 wx.getStorageSync / setStorageSync。
// 运行：node tests/store.test.js（或 npm test）。退出码非 0 表示有用例失败，可用于 CI 拦截。

const assert = require('assert');
const daily = require('../utils/daily-store');
const notes = require('../utils/note-store');

const storage = Object.create(null);
global.wx = {
    getStorageSync(key) {
        return key in storage ? storage[key] : '';
    },
    setStorageSync(key, value) {
        storage[key] = value;
    },
};

let passed = 0;
const failures = [];

function test(name, fn) {
    try {
        fn();
        passed += 1;
        console.log('  PASS  ' + name);
    } catch (error) {
        failures.push({ name, error });
        console.log('  FAIL  ' + name + ' -> ' + error.message);
    }
}

function reset() {
    Object.keys(storage).forEach(function (key) {
        delete storage[key];
    });
}

console.log('daily-store:');
test('六维定义数量为 6', function () {
    assert.strictEqual(daily.DIMENSIONS.length, 6);
});

test('初始当天六维全为未完成', function () {
    reset();
    const day = daily.getDay(new Date(2026, 11, 10)).data;
    assert.strictEqual(Object.keys(day).length, 6);
    assert.strictEqual(day.time, false);
});

test('打卡「时间」维度成功', function () {
    reset();
    const result = daily.toggleDimension(new Date(2026, 11, 10), 'time');
    assert.strictEqual(result.error, null);
    assert.strictEqual(result.data.time, true);
});

test('再次点击取消打卡（幂等切换）', function () {
    reset();
    const day = new Date(2026, 11, 10);
    daily.toggleDimension(day, 'time');
    const result = daily.toggleDimension(day, 'time');
    assert.strictEqual(result.data.time, false);
});

test('完成度 2/6 = 33%', function () {
    reset();
    const day = new Date(2026, 11, 10);
    daily.toggleDimension(day, 'time');
    daily.toggleDimension(day, 'reading');
    const stats = daily.getStats(day).data;
    assert.strictEqual(stats.doneCount, 2);
    assert.strictEqual(stats.total, 6);
    assert.strictEqual(stats.percent, 33);
});

test('连续 3 天（12-10/11/12 各完成一维）', function () {
    reset();
    daily.toggleDimension(new Date(2026, 11, 10), 'time');
    daily.toggleDimension(new Date(2026, 11, 11), 'energy');
    daily.toggleDimension(new Date(2026, 11, 12), 'health');
    assert.strictEqual(daily.getStats(new Date(2026, 11, 12)).data.streak, 3);
});

test('今天未打卡时连续天数从昨天起算，不清零', function () {
    reset();
    daily.toggleDimension(new Date(2026, 11, 10), 'time');
    daily.toggleDimension(new Date(2026, 11, 11), 'energy');
    daily.toggleDimension(new Date(2026, 11, 12), 'health');
    assert.strictEqual(daily.getStats(new Date(2026, 11, 13)).data.streak, 3);
});

test('未知维度被拒绝（INVALID_ID）', function () {
    reset();
    const result = daily.toggleDimension(new Date(2026, 11, 10), 'unknown');
    assert.ok(result.error);
    assert.strictEqual(result.error.code, 'INVALID_ID');
});

console.log('note-store:');
test('金句新增并去除首尾空格', function () {
    reset();
    const result = notes.create(new Date(2026, 11, 12), '  今天读了《掌控习惯》  ');
    assert.strictEqual(result.error, null);
    assert.strictEqual(result.data.text, '今天读了《掌控习惯》');
});

test('金句列表返回 1 条', function () {
    reset();
    const day = new Date(2026, 11, 12);
    notes.create(day, '第一条');
    assert.strictEqual(notes.list(day).data.length, 1);
});

test('空白金句被拒绝（INVALID_PAYLOAD）', function () {
    reset();
    const result = notes.create(new Date(2026, 11, 12), '   ');
    assert.ok(result.error);
    assert.strictEqual(result.error.code, 'INVALID_PAYLOAD');
});

test('金句按日期隔离', function () {
    reset();
    notes.create(new Date(2026, 11, 12), '十二号的记录');
    assert.strictEqual(notes.list(new Date(2026, 11, 11)).data.length, 0);
});

test('金句删除成功', function () {
    reset();
    const day = new Date(2026, 11, 12);
    notes.create(day, '待删除');
    const id = notes.list(day).data[0].id;
    const result = notes.remove(day, id);
    assert.strictEqual(result.error, null);
    assert.strictEqual(result.data.removed, 1);
});

test('删除后列表为空', function () {
    reset();
    const day = new Date(2026, 11, 12);
    notes.create(day, '待删除');
    const id = notes.list(day).data[0].id;
    notes.remove(day, id);
    assert.strictEqual(notes.list(day).data.length, 0);
});

test('删除不存在的 id 被拒绝（NOT_FOUND）', function () {
    reset();
    const result = notes.remove(new Date(2026, 11, 12), 'not-exist');
    assert.ok(result.error);
    assert.strictEqual(result.error.code, 'NOT_FOUND');
});

console.log('');
if (failures.length > 0) {
    console.error('FAILED: ' + failures.length + ' / ' + (passed + failures.length));
    process.exit(1);
}
console.log('ALL PASS (' + passed + '/' + passed + ')');
