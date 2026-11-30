const BaseRepository = require('./baseRepository');
const { isUsingMock, getMockStore } = require('../config/db');

class PollRepository extends BaseRepository {
  constructor() {
    const Poll = isUsingMock() ? null : require('../models/Poll');
    super(Poll, 'polls');
  }

  async vote(pollId, optionIndex, userId) {
    if (isUsingMock()) {
      const store = getMockStore();
      // Find poll embedded in post or in polls array
      let poll = store.polls && store.polls.find(p => p._id === pollId);
      if (!poll) {
        // Search in posts
        const post = store.posts.find(p => p.poll && p.poll._id === pollId);
        if (post) poll = post.poll;
      }
      if (!poll) return null;
      // Remove from all options first (change vote)
      poll.options.forEach(opt => {
        opt.voters = opt.voters.filter(v => v !== userId);
      });
      // Add to selected option
      if (poll.options[optionIndex]) {
        poll.options[optionIndex].voters.push(userId);
      }
      return poll;
    }
    const Poll = require('../models/Poll');
    // Remove existing vote
    await Poll.updateOne(
      { _id: pollId },
      { $pull: { 'options.$[].voters': userId } }
    );
    // Add new vote
    await Poll.updateOne(
      { _id: pollId },
      { $addToSet: { [`options.${optionIndex}.voters`]: userId } }
    );
    return Poll.findById(pollId).lean();
  }
}

module.exports = new PollRepository();
