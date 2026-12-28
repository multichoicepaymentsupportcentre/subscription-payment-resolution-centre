module.exports = async (req, res) => {
<<<<<<< HEAD
  return res.status(410).json({
    success: false,
    message: "Public account lookup is disabled."
=======
  return res.status(403).json({
    success: false,
    message: "Direct account lookup is not available."
>>>>>>> 933a9c94482d1de25cfb44da1b1471d2fcf41f1d
  });
};
