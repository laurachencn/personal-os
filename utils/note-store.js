// 金句 / 想法速记：按日期存文本条目列表。
// 数据层单独封装，上云时只替换本文件实现，页面调用方式（list / create / remove）不变。

const STORAGE_KEY = 'personal-os-notes';

const INVALID_PAYLOAD_ERROR = {
    code: 'INVALID_PAYLOAD',
    message: '内容不能为空',
};
const INVALID_ID_ERROR = {
    code: 'INVALID_ID',
    message: '缺少条目 id',
};
const MAX_LENGTH = 500;

let idCounter = 0;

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
        return { code: 'CLIENT_EXCEPTION', message: '保存失败' };
    }
}

function dateKey(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

function list(date) {
    const map = readMap() || {};
    const key = dateKey(date);
    const items = Array.isArray(map[key]) ? map[key] : [];
    return {
        data: items.filter(isValidNote).sort(function (a, b) {
            return b.createdAt - a.createdAt;
        }),
        error: null,
    };
}

function create(date, text) {
    const content = typeof text === 'string' ? text.trim() : '';
    if (content === '') {
        return { data: null, error: INVALID_PAYLOAD_ERROR };
    }
    const now = Date.now();
    idCounter = (idCounter + 1) % 1000000;
    const note = {
        id: String(now) + '-' + String(idCounter),
        text: content.slice(0, MAX_LENGTH),
        createdAt: now,
    };
    const key = dateKey(date);
    const map = readMap() || {};
    const items = Array.isArray(map[key]) ? map[key].filter(isValidNote) : [];
    items.unshift(note);
    map[key] = items;
    const writeError = writeMap(map);
    if (writeError) {
        return { data: null, error: writeError };
    }
    return { data: note, error: null };
}

function remove(date, id) {
    if (typeof id !== 'string' || id.trim() === '') {
        return { data: null, error: INVALID_ID_ERROR };
    }
    const key = dateKey(date);
    const map = readMap() || {};
    const items = Array.isArray(map[key]) ? map[key].filter(isValidNote) : [];
    const filtered = items.filter(function (item) { return item.id !== id; });
    if (filtered.length === items.length) {
        return { data: null, error: { code: 'NOT_FOUND', message: '条目不存在' } };
    }
    map[key] = filtered;
    const writeError = writeMap(map);
    if (writeError) {
        return { data: null, error: writeError };
    }
    return { data: { removed: 1 }, error: null };
}

function isValidNote(item) {
    return item !== null
        && typeof item === 'object'
        && typeof item.id === 'string'
        && typeof item.text === 'string'
        && typeof item.createdAt === 'number';
}

function pad(value) {
    return value < 10 ? '0' + String(value) : String(value);
}

module.exports = {
    list: list,
    create: create,
    remove: remove,
};
