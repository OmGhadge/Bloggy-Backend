import jwt from "jsonwebtoken";
const JWT_SECRET="my_secret";


export function middleware(req,res,next){

   const authHeader=req.headers.authorization;
  const token=authHeader.split(' ')[1];
   if(authHeader){
  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }
    jwt.verify(token,JWT_SECRET,(err,user)=>{
    if (err) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
      req.user=user;
      next();
    })
   }
  
}