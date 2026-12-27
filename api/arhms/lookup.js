module.exports = async (req, res) => {
  return res.status(403).json({
    success: false,
    message: "Direct account lookup is not available."
  });
};
