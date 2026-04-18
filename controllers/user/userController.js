const User = require('../../models/userSchema');
const env = require('dotenv').config();
const nodemailer = require('nodemailer');
const bcrypt = require('bcrypt')


const pageNotFound = async (req,res)=>{
    try {
        res.render('page-404')
    } catch (error) {
        res.redirect('/pageNotFound')
        
    }
}

const loadHomepage = async (req, res) => {
    try {

        const userId = req.session.user;

        if (userId) {

            const userData = await User.findById(userId);

            res.render('home', { user: userData });

        } else {

            res.render('home', { user: null });

        }

    } catch (error) {

        console.log('error:', error);
        res.status(500).send('server error');

    }
};

const loadSignup = async(req,res)=>{
    try {
        return res.render('signup')
    } catch (error) {
        console.log('homepage not loading',error);
        res.status(500).send('Server Error')
    }
}

function generateOtp(){
    return Math.floor(100000 + Math.random()*900000).toString()
}
async function sendverificationEmail(email,otp){
    try {
        
        const transporter = nodemailer.createTransport({
            service:'gmail',
            port:587,
            secure:false,
            requireTLS:true,
            auth:{
                user:process.env.NODEMAILER_EMAIL,
                pass:process.env.NODEMAILER_PASSWORD
            }
        })

        const info = await transporter.sendMail({ 
            from:process.env.NODEMAILER_EMAIL,
            to:email,
            subject:'Verify your account',
            text:`Your OTP is ${otp}`,
            html:`<b>Your OTP: ${otp}</b>`
        })
        return info.accepted.length >0

    } catch (error) {
        console.error('Error sending email',error);
        return false
    }
}

const signup = async(req,res)=>{
    try {
        const {name,email,password,cpassword} = req.body;
        if(password !== cpassword){
            return res.render('signup',{message:'password do not match'})
        }

        const findUser = await User.findOne({email});
        if(findUser){
            return res.render('signup',{message:'User with this email already exist'})
        }

        const otp = generateOtp();
        const emailSent = await sendverificationEmail(email,otp);
        if(!emailSent){
            return res.json('email-error');
        }
        
        req.session.userOtp = otp;
        req.session.userData = {name,email,password};
        
        res.render('verify-otp');
        console.log('OTP Sent',otp);

    } catch (error) {
        console.error('signup error',error);
        res.redirect('/pageNotFound')
        
    }
}

const securePassword = async (password)=>{
    try {
        const passwordHash = await bcrypt.hash(password,10)
        return passwordHash
        
    } catch (error) {
        
    }
}

const verifyOtp = async (req,res)=>{
    try {

        const {otp} = req.body;

        console.log(otp);

        if(otp===req.session.userOtp){
            const user = req.session.userData
            const passwordHash = await securePassword(user.password);

            const saveUserData = new User({
                name:user.name,
                email:user.email,
                password:passwordHash,
            })
            await saveUserData.save()
            req.session.user = saveUserData._id;
            res.json({success:true,redirectUrl:'/home'})
        }else{
            res.status(400).json({success:false,message:'Invalid OTP, Please try again'})
        }

    } catch (error) {
        console.error('Error Verifying OTP',error);
        res.status(500).json({success:false,message:'An error occured'})
    }
}

const resendOtp = async (req,res)=>{
    try {
        const {email} = req.session.userData;
        if(!email){
            return res.status(400).json({success:false,message:'Email not found in session'})
        }
        const otp = generateOtp();
        req.session.userOtp = otp;

        const emailSent = await sendverificationEmail(email,otp);
        if(emailSent){
            console.log('Resend OTP:',otp);
            res.status(200).json({success:true,message:'OTP Resend Successfuuly'})
            
        }else{
            res.status(500).json({success:false,message:'Failed to resend OTP,Please try again'})
        }

    } catch (error) {
        console.error('Error resending OTP',error)
        res.status(500).json({success:false,message:'Intenal Server Error, Please try again'})
        
    }
}

const loadLogin = async (req,res)=>{
    try {
        
        if(!req.session.user){
            return res.render('login')
        }else{
            res.redirect('/home')
        }

    } catch (error) {
        res.redirect('/pageNotFound')
    }
}

const login = async (req,res)=>{
    try {
        
        const {email,password} = req.body;
        const findUser = await User.findOne({isAdmin:0,email:email});

        if(!findUser){
            return res.render('login',{message:'User not found'})
        }
        if(findUser.isBlocked){
            res.render('login',{message:'User is blocked by admin'})
        }

        const passwordMatch = await bcrypt.compare(password,findUser.password);
        
        if(!passwordMatch){
            return res.render('login',{message:'Incorrect Password'})
        }
        req.session.user = findUser._id;
        res.redirect('/home')

    } catch (error) {
        console.error('login error',error);
        res.render('login',{message:'login failed, please try again later'})
    }
}

const logout = async (req,res)=>{
    try {

        req.session.destroy((err)=>{
            if(err){
                console.log('Session destuction error',err.message);
                return res.redirect('/pageNotFound')
            }
            return res.redirect('/login')
        })
        
    } catch (error) {
        console.log('Logout error',error);
        res.redirect('/pageNotFound')
        
    }
}

module.exports = {
    loadHomepage,
    loadSignup,
    signup,
    verifyOtp,
    resendOtp,
    loadLogin,
    pageNotFound,
    login,
    logout,


}