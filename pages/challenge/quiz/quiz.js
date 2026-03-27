const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    questionType: 'zh2ja',
    currentQuestion: null,
    userInput: '',
    result: null,
    streak: 0,
    totalAnswered: 0,
    correctCount: 0,
  },

  onLoad: function (options) {
    const { questionType, mode, groupId } = options;
    this.setData({
      questionType: questionType || 'zh2ja',
      mode: mode || 'random',
      groupId: groupId || '',
    });
    this.generateQuestion();
  },

  getOpenid: function () {
    return app.globalData.openid || wx.getStorageSync('openid');
  },

  generateQuestion: function () {
    const openid = this.getOpenid();
    if (!openid) {
      wx.showToast({ title: '登录中...', icon: 'none' });
      return;
    }

    const { mode, groupId, questionType } = this.data;

    let query = { _openid: openid, 'examples.0': { $exists: true } };

    if (mode === 'group' && groupId) {
      query.groupId = groupId;
    }

    db.collection('grammar')
      .where(query)
      .field({ examples: true, groupName: true })
      .get()
      .then((res) => {
        if (res.data.length === 0) {
          wx.showModal({
            title: '提示',
            content: '暂无符合条件的例句',
            showCancel: false,
            success: () => wx.navigateBack(),
          });
          return;
        }

        const randomGrammar = res.data[Math.floor(Math.random() * res.data.length)];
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

  exitChallenge: function () {
    wx.navigateBack();
  },
});
