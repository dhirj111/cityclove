const BaseRepository = require('./baseRepository');
const { isUsingMock, getMockStore } = require('../config/db');

class ReportRepository extends BaseRepository {
  constructor() {
    const Report = isUsingMock() ? null : require('../models/Report');
    super(Report, 'reports');
  }

  async findByStatus(status, options = {}) {
    return this.findAll({ status }, { sort: { createdAt: -1 }, ...options });
  }

  async updateStatus(reportId, status) {
    return this.update(reportId, { status });
  }
}

module.exports = new ReportRepository();
