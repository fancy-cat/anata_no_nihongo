const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    mode: 'random', // random 或 group
    groups: [],
    groupIndex: 0,
    currentQuestion: null,
    questionType: 'zh2ja', // zh2ja: 中译日，ja2zh: 日译中
    userInput: '',
    result: null, // correct, wrong, null
    streak: 0, // 连续答对次数
    totalAnswered: 0,
    correctCount: 0,
  },

  onLoad: function () {
    this.loadGroups();
  },

  getOpenid: function () {
    return app.globalData.openid || wx.getStorageSync('openid');
  },

  loadGroups: function () {
    const openid = this.getOpenid();
    if (!openid) return;

    db.collection('grammar_groups')
      .where({ _openid: openid })
      .orderBy('createDate', 'asc')
      .get()
      .then((res) => {
        const groups = res.data.map((item) => ({
          value: item._id,
          label: item.name || (item.nameA + (item.nameC ? ':' + item.nameC : '')),
        }));
        if (groups.length > 0) {
          groups.unshift({ value: 'all', label: '全部分组' });
        }
        this.setData({ groups });
      });
  },

  onModeChange: function (e) {
    this.setData({
      mode: e.currentTarget.dataset.mode,
      groupIndex: e.currentTarget.dataset.mode === 'group' ? 1 : 0,
    });
  },

  onGroupChange: function (e) {
    this.setData({ groupIndex: e.detail.value });
  },

  onTypeChange: function (e) {
    this.setData({
      questionType: e.currentTarget.dataset.type,
      currentQuestion: null,
      result: null,
      userInput: '',
    });
  },

  startChallenge: function () {
    this.generateQuestion();
  },

  generateQuestion: function () {
    const openid = this.getOpenid();
    if (!openid) {
      wx.showToast({ title: '登录中...', icon: 'none' });
      return;
    }

    const { mode, groupIndex, groups, questionType } = this.data;

    let query = { _openid: openid, 'examples.0': { $exists: true } };

    if (mode === 'group' && groups[groupIndex] && groups[groupIndex].value !== 'all') {
      query.groupId = groups[groupIndex].value;
    }

    db.collection('grammar')
      .where(query)
      .field({ examples: true, groupName: true })
      .get()
      .then((res) => {
        if (res.data.length === 0) {
          wx.showToast({ title: '暂无符合条件的例句', icon: 'none' });
          return;
        }

        // 随机选择一个语法点
        const randomGrammar = res.data[Math.floor(Math.random() * res.data.length)];
        // 随机选择一个例句
        const randomExample = randomGrammar.examples[Math.floor(Math.random() * randomGrammar.examples.length)];

        this.setData({
          currentQuestion: {
            grammar: randomGrammar,
            example: randomExample,
          },
          userInput: '',
          result: null,
        });
      })
      .catch((err) => {
        console.error('生成题目失败', err);
        wx.showToast({ title: '生成失败', icon: 'none' });
      });
  },

  onInput: function (e) {
    this.setData({ userInput: e.detail.value });
  },

  submitAnswer: function () {
    const { currentQuestion, questionType, userInput } = this.data;

    if (!userInput.trim()) {
      wx.showToast({ title: '请输入答案', icon: 'none' });
      return;
    }

    const correctAnswer = questionType === 'zh2ja' ? currentQuestion.example.ja : currentQuestion.example.zh;
    const isCorrect = userInput.trim().toLowerCase() === correctAnswer.trim().toLowerCase();

    this.setData({
      result: isCorrect ? 'correct' : 'wrong',
      totalAnswered: this.data.totalAnswered + 1,
      correctCount: isCorrect ? this.data.correctCount + 1 : this.data.correctCount,
      streak: isCorrect ? this.data.streak + 1 : 0,
    });

    if (!isCorrect) {
      wx.vibrateShort();
    }
  },

  nextQuestion: function () {
    this.setData({
      currentQuestion: null,
      result: null,
      userInput: '',
    });
    this.generateQuestion();
  },

  showAnswer: function () {
    const { currentQuestion, questionType } = this.data;
    const answer = questionType === 'zh2ja' ? currentQuestion.example.ja : currentQuestion.example.zh;

    wx.showModal({
      title: '查看答案',
      content: answer,
      showCancel: false,
    });
  },
});
