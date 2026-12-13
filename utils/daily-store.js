// 每日 6 维记录：以本地日期字符串为 key，存当天各维度是否完成 + 备注。
// 单独封装是为了让完成度/连续天数的计算不污染页面；上云时只替换本文件的读写实现，
// 页面调用方式（getDay / toggleDimension / getStats）保持不变。

const STORAGE_KEY = 'personal-os-daily';

const DIMENSIONS = [
    { id: 'time', label: '时间', hint: '今日计划' },
    { id: 'energy', label: '精力', hint: '状态在线' },
    { id: 'work', label: '工作', hint: '研发推进' },
    { id: 'family', label: '家庭', hint: '孩子陪伴' },
    { id: 'health', label: '运动', hint: '身体活动' },
    { id: 'reading', label: '阅读', hint: '读书学习' },
];

function dateKey(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

function readMap() {
    try {
        const value = wx.getStorageSync(STORAGE_KEY);
        if (value && typeof value === 'object' && !Array.isArray(value)) {
            return value;
        }
    } catch (_) {
        return null;
    }
    return {};
}

function writeMap(map) {
    try {
        wx.setStorageSync(STORAGE_KEY, map);
        return null;
    } catch (_) {
        return { code: 'CLIENT_EXCEPTION', message: '保存记录失败' };
    }
}

// 返回某天的 6 维完成映射：{ time: true, energy: false, ... }
function getDay(date) {
    const map = readMap();
    if (!map) {
        return { data: emptyDay(), error: null };
    }
    const record = map[dateKey(date)];
    return { data: normalizeDay(record), error: null };
}

function emptyDay() {
    const result = {};
    for (let i = 0; i < DIMENSIONS.length; i += 1) {
        result[DIMENSIONS[i].id] = false;
    }
    return result;
}

function normalizeDay(record) {
    const result = emptyDay();
    if (record && typeof record === 'object' && !Array.isArray(record)) {
        for (let i = 0; i < DIMENSIONS.length; i += 1) {
            result[DIMENSIONS[i].id] = record[DIMENSIONS[i].id] === true;
        }
    }
    return result;
}

// 切换某天某维度的完成状态；返回切换后该天的完整映射。
function toggleDimension(date, dimensionId) {
    const valid = DIMENSIONS.some(function (d) { return d.id === dimensionId; });
    if (!valid) {
        return { data: null, error: { code: 'INVALID_ID', message: '未知维度' } };
    }
    const key = dateKey(date);
    const map = readMap() || {};
    const current = normalizeDay(map[key]);
    current[dimensionId] = !current[dimensionId];
    map[key] = current;
    const writeError = writeMap(map);
    if (writeError) {
        return { data: null, error: writeError };
    }
    return { data: current, error: null };
}

// 统计：今日完成数、完成度百分比、连续达标天数。
// 达标口径：当天至少完成一个维度；今天未打卡则从昨天起算，避免白天误清零。
function getStats(today) {
    const map = readMap() || {};
    const day = normalizeDay(map[dateKey(today)]);
    const doneCount = DIMENSIONS.reduce(function (sum, d) {
        return sum + (day[d.id] ? 1 : 0);
    }, 0);
    const percent = Math.round((doneCount / DIMENSIONS.length) * 100);

    const hasAny = function (record) {
        if (!record || typeof record !== 'object' || Array.isArray(record)) {
            return false;
        }
        return DIMENSIONS.some(function (d) { return record[d.id] === true; });
    };

    const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (!hasAny(map[dateKey(cursor)])) {
        cursor.setDate(cursor.getDate() - 1);
    }
    let streak = 0;
    while (streak < 3660) {
        if (!hasAny(map[dateKey(cursor)])) {
            break;
        }
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
    }
    return {
        data: { doneCount: doneCount, total: DIMENSIONS.length, percent: percent, streak: streak },
        error: null,
    };
}

function pad(value) {
    return value < 10 ? '0' + String(value) : String(value);
}

module.exports = {
    DIMENSIONS: DIMENSIONS,
    getDay: getDay,
    toggleDimension: toggleDimension,
    getStats: getStats,
};
