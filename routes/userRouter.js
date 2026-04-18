const express = require('express')
const router = express.Router();
const userController = require('../controllers/user/userController');
const { route } = require('../app');
const passport = require('passport');

router.get('/pageNotFound',userController.pageNotFound)

router.get('/home',userController.loadHomepage)
router.get('/signup',userController.loadSignup)
router.post('/signup',userController.signup)
router.post('/verify-otp',userController.verifyOtp)
router.post('/resend-otp',userController.resendOtp)
router.get('/auth/google',passport.authenticate('google',{scope:['profile','email',]}));
router.get('/auth/google/callback',passport.authenticate('google',{failureRedirect:'/signup'}),(req,res)=>{
    res.redirect('/home')
})

router.get('/login',userController.loadLogin)
router.post('/login',userController.login)
router.get('/logout',userController.logout)

module.exports = router