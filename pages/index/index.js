const dailyStore = require('../../utils/daily-store');
const noteStore = require('../../utils/note-store');

// 一天统一用「本地当天 00:00」作为锚点，页面停留跨零点时用 onShow 刷新。
function todayAnchor() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

Page({
    data: {
        dimensions: [],
        stats: { doneCount: 0, total: 6, percent: 0, streak: 0 },
        notes: [],
        noteDraft: '',
        dateLabel: '',
        greeting: '',
    },

    onLoad() {
        this.setData({
            dimensions: dailyStore.DIMENSIONS.map(function (d) {
                return { id: d.id, label: d.label, hint: d.hint, done: false };
            }),
        });
    },

    onShow() {
        this.refresh();
    },

    refresh() {
        const today = todayAnchor();
        const day = dailyStore.getDay(today).data;
        const stats = dailyStore.getStats(today).data;
        const notes = noteStore.list(today).data;
        const dimensions = dailyStore.DIMENSIONS.map(function (d) {
            return { id: d.id, label: d.label, hint: d.hint, done: day[d.id] === true };
        });
        this.setData({
            dimensions: dimensions,
            stats: stats,
            notes: notes,
            dateLabel: formatDateLabel(today),
            greeting: greetingByHour(new Date().getHours()),
        });
    },

    handleToggle(event) {
        const id = event.currentTarget.dataset.id;
        const result = dailyStore.toggleDimension(todayAnchor(), id);
        if (result.error) {
            wx.showToast({ title: result.error.message, icon: 'none' });
            return;
        }
        this.refresh();
    },

    onNoteInput(event) {
        this.setData({ noteDraft: event.detail.value });
    },

    handleAddNote() {
        const result = noteStore.create(todayAnchor(), this.data.noteDraft);
        if (result.error) {
            wx.showToast({ title: result.error.message, icon: 'none' });
            return;
        }
        this.setData({ noteDraft: '' });
        this.refresh();
        wx.showToast({ title: '已记下', icon: 'success' });
    },

    handleRemoveNote(event) {
        const id = event.currentTarget.dataset.id;
        const that = this;
        wx.showModal({
            title: '删除这条记录',
            content: '删除后无法恢复',
            success(res) {
                if (!res.confirm) {
                    return;
                }
                const result = noteStore.remove(todayAnchor(), id);
                if (result.error) {
                    wx.showToast({ title: result.error.message, icon: 'none' });
                    return;
                }
                that.refresh();
            },
        });
    },
});

function formatDateLabel(date) {
    const week = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()];
    return (date.getMonth() + 1) + '月' + date.getDate() + '日 · 周' + week;
}

function greetingByHour(hour) {
    if (hour < 6) {
        return '夜深了，早点休息';
    }
    if (hour < 11) {
        return '早上好，从一件小事开始';
    }
    if (hour < 14) {
        return '中午好，照顾好精力';
    }
    if (hour < 18) {
        return '下午好，稳步推进';
    }
    return '晚上好，回顾今天吧';
}
