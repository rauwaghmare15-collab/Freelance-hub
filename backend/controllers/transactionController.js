const Transaction = require('../models/Transaction');

exports.getMyTransactions = async (req, res, next) => {
  try {
    const query =
      req.user.role === 'admin'
        ? {}
        : { $or: [{ client: req.user._id }, { freelancer: req.user._id }] };

    const transactions = await Transaction.find(query)
      .populate('project', 'title status')
      .populate('client', 'name company email')
      .populate('freelancer', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, transactions });
  } catch (err) {
    next(err);
  }
};
