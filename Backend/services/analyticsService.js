const Metric = require('../models/Metric');

async function getOverview(projectId) {
  const [overview] = await Metric.aggregate([
    { $match: { projectId } },
    {
      $group: {
        _id: null,
        totalRequests: { $sum: 1 },
        averageResponseTime: { $avg: '$responseTime' },
        errorCount: {
          $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] },
        },
      },
    },
    {
      $project: {
        _id: 0,
        totalRequests: 1,
        averageResponseTime: 1,
        errorCount: 1,
        errorRate: {
          $multiply: [
            { $divide: ['$errorCount', '$totalRequests'] },
            100,
          ],
        },
      },
    },
  ]);

  if (!overview) {
    return {
      totalRequests: 0,
      averageResponseTime: 0,
      errorCount: 0,
      errorRate: 0,
    };
  }

  return {
    ...overview,
    averageResponseTime: Number(overview.averageResponseTime.toFixed(2)),
    errorRate: Number(overview.errorRate.toFixed(2)),
  };
}

function getEndpointStats(projectId) {
  return Metric.aggregate([
    { $match: { projectId } },
    {
      $group: {
        _id: { endpoint: '$endpoint', method: '$method' },
        requestCount: { $sum: 1 },
        averageResponseTime: { $avg: '$responseTime' },
        errorCount: {
          $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] },
        },
      },
    },
    {
      $project: {
        _id: 0,
        endpoint: '$_id.endpoint',
        method: '$_id.method',
        requestCount: 1,
        averageResponseTime: { $round: ['$averageResponseTime', 2] },
        errorCount: 1,
      },
    },
    { $sort: { endpoint: 1, method: 1 } },
  ]);
}

async function getErrors(projectId, page, limit) {
  const filter = { projectId, statusCode: { $gte: 400 } };
  const [errors, total] = await Promise.all([
    Metric.find(filter)
      .select('endpoint method statusCode responseTime timestamp')
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Metric.countDocuments(filter),
  ]);

  return { errors, page, limit, total };
}

function getRecentMetrics(projectId) {
  return Metric.find({ projectId })
    .select('method endpoint statusCode responseTime timestamp')
    .sort({ timestamp: -1 })
    .limit(10)
    .lean();
}

function getTimeline(projectId, period) {
  const now = new Date();
  const durationMs = period === '24h'
    ? 24 * 60 * 60 * 1000
    : period === '7d'
      ? 7 * 24 * 60 * 60 * 1000
      : 30 * 24 * 60 * 60 * 1000;
  const intervalMs = period === '24h'
    ? 60 * 60 * 1000
    : 24 * 60 * 60 * 1000;
  const start = new Date(now.getTime() - durationMs);

  return Metric.aggregate([
    { $match: { projectId, timestamp: { $gte: start, $lte: now } } },
    {
      $group: {
        _id: {
          $toDate: {
            $multiply: [
              { $floor: { $divide: [{ $toLong: '$timestamp' }, intervalMs] } },
              intervalMs,
            ],
          },
        },
        requestCount: { $sum: 1 },
      },
    },
    { $project: { _id: 0, timestamp: '$_id', requestCount: 1 } },
    { $sort: { timestamp: 1 } },
  ]);
}

module.exports = { getOverview, getEndpointStats, getErrors, getRecentMetrics, getTimeline };
