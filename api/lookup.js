module.exports = async (req, res) => {
  return res.status(410).json({
    success: false,
    message: "Public account lookup is disabled."
  });
};
