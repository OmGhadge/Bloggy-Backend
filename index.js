import express from "express"
import cors from "cors"
import { BlogPost, Comment, User } from "./schema.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken"
import { middleware } from "./middleware.js";
import mongoose from "mongoose";
const JWT_SECRET="my_secret";
const CONNECTION_STRING="mongodb+srv://admin:root123@cluster0.crpspmv.mongodb.net/";
mongoose.connect(CONNECTION_STRING,{
      useNewUrlParser: true,
  useUnifiedTopology: true
}).then(()=>console.log("mongodb connnected successfully"))
.catch((err)=>console.log("Error connecting to mongodb ",err))

const app=express();
app.use(cors());
app.use(express.json());
// endpoints ->
// get all blogs
app.get("/blogs",middleware,async (req,res)=>{
    const user=req.user;
    if(!user){
      res.status(400).json({message:"user not found"});
      return;
    }
    const posts=await BlogPost.find();
    res.status(201).json({message:"Blogs fetched successfully",posts:posts});
    return;
})

app.get("/blogs/:id",middleware,async (req,res)=>{
  try{
    const user=req.user;
     const id=req.params.id;
    const post=await BlogPost.findById(id);
  console.log(post);
    if(!post){
        res.status(400).json({message:"post not found!"});
        return;
    }
res.status(201).json({message:"BlogPost fetched successfully!",BlogPost:post});
return;
}catch(err){
    res.status(500).json({message:err});
    return;
}


})

app.get("/comments/:id",middleware,async (req,res)=>{
  try{
    const user=req.user;
     const blogId=req.params.id;
    const comments=await Comment.find({post:blogId});
  console.log(comments);
    if(!comments){
        res.status(400).json({message:"post not found!"});
        return;
    }
res.status(201).json({message:"Comments fetched successfully!",Comments:comments});
return;
}catch(err){
    res.status(500).json({message:err});
    return;
}


})
// post a blog 

app.post("/blogs",middleware,async(req,res)=>{
  try{
  const user=req.user;
  const {content,title}=req.body;
  if(!content && !title){
    res.status(400).json({message:"missing fields!"});
    return;
  }
  const post=await BlogPost.create({
    title:title,
    content:content,
    author:user._id
  })
  res.status(201).json({message:"Blog post created successfully",post:post});
  return;
  
  }catch(err){
   res.status(500).json({message:err});
   return;
  }

})


app.post("/comments/:id",middleware,async(req,res)=>{
  try{
  const user=req.user;
  const postId=req.params.id;
  const {content}=req.body;
  if(!content){
    res.status(400).json({message:"missing fields!"});
    return;
  }
  const comment=await Comment.create({
    content:content,
    author:user._id,
    post:postId
  })
  res.status(201).json({message:"Comment posted successfully",comment:comment});
  return;
  
  }catch(err){
   res.status(500).json({message:err});
   return;
  }

})
// edit -> updaet a blog

app.put("/blogs/likes/:id",middleware,async(req,res)=>{
  try{
      const user=req.user;
  const id=req.params.id;
    const post=await BlogPost.findById(id);
  console.log(post);
if(!post){
    res.status(400).json({message:"post not found!"});
    return;
}
const authorId=post.author.toString();


if(req.body.like===null){
  res.status(400).json({message:"like not found!"});
  return;
}
if(req.body.like===true){
  if(post.likes.includes(user._id)){
    res.status(400).json({message:"Cant like twice!"});
    return;
  }
  post.likes.push(user._id);
  await post.save();
  res.status(201).json({message:"Post liked Successfully!",like:true,BlogPost:post});
  return;
}else if(req.body.like===false){
  if(!post.likes.includes(user._id)){
    res.status(400).json({message:"User hasnt liked the post!"});
    return;
  }
  post.likes=post.likes.filter(id=>id.toString()!==user._id.toString());
  await post.save();
  res.status(201).json({message:"Post unliked successfully!",like:false,BlogPost:post});
}
  

  }catch(err){
    res.status(500).json({message:err});
    return;
}
})
app.put("/blogs/:id",middleware,async(req,res)=>{
  try{
  const user=req.user;
  const id=req.params.id;
    const post=await BlogPost.findById(id);
  console.log(post);
if(!post){
    res.status(400).json({message:"post not found!"});
    return;
}
const authorId=post.author.toString();
if(authorId!==user._id){
    res.status(400).json({message:"user not authorised!"});
    return;
}
if(req.body.title){
    post.title=req.body.title;
}
if(req.body.content){
    post.content=req.body.content;
}
// if(req.body.like!=null){
//   if(req.body.like===true){
//   if(post.likes.includes(req.user._id)){
//   post.likes.push(req.user._id);
//   }
//   }else if(req.body.like===false){
//     if(post.likes.includes(req.user._id)){
//       post.likes = post.likes.filter(id => id.toString() !== user._id.toString());
//     }
//   }


// }

await post.save();
res.status(201).json({message:"BlogPost updated successfully!",BlogPost:post});
return;
}catch(err){
    res.status(500).json({message:err});
    return;
}

})
// delete a blog
app.delete("/blogs/:id",middleware,async(req,res)=>{
  const user=req.user;
  const id=req.params.id;
  const post = await BlogPost.findById(id);
  let authorId=post.author.toString();
  // if(typeof authorId !== "string"){
  //  authorId=authorId.toString();
  // }
  if(authorId!==user._id){
    res.status(400).json({message:"Not authorised!"});
    return;
  }
 const deletedBlogPost= await BlogPost.findByIdAndDelete(id);
 console.log("--------------------");
console.log("deletedBlogPost: ",deletedBlogPost);
console.log("--------------------");
if(deletedBlogPost){
    res.status(201).json({message:"BlogPost deleted successfully",deletedBlogPost:deletedBlogPost});
    return;
}else{
    res.status(400).json({message:"BlogPost not found!"});
}

})
// user
// sign up 
app.post("/auth/signup",async (req,res)=>{

try{
      const {name,email,password}=req.body;
      console.log(password);
  if(!name && !email && !password){
    res.status(400).json({message:"Fields cant be empty"});
    return;
  }
 const exists=await User.findOne({email:email});
 console.log(exists);
  if(exists){
    res.status(400).json({message:"User already exists!"});
    return;
  }
  const hashedPassword=await bcrypt.hash(password,10);
  const user=await User.create({
    name:name,
    email:email,
    password:hashedPassword
  });

 const token= jwt.sign({
    _id:user._id,
    name:name,
    email:email
  },JWT_SECRET,{ expiresIn: '1h' });

  res.status(201).json({message:"User registered successfully",token:token});
return;
}catch(err){
         res.status(500).json({message:err});
         return;
}
 

 

})

// sign in
app.post("/auth/signin",async(req,res)=>{
    const {email,password}=req.body;
    try{

   if(!email && !password){
    res.status(400).json({message:"fields cant be empty!"});
    return;
}
// check in db
const user=await User.findOne({email:email});
if(!user){
    res.status(500).json({message:"User doesnt exist please signup"});
    return;
}

const match=await bcrypt.compare(password,user.password);
if(!match){
    res.status(400).json({message:"Incorrect password"});
    return;
}

const token=jwt.sign({
    _id:user._id,
    name:user.name,
    email:email,
},JWT_SECRET,{ expiresIn: '1h' })

res.status(201).json({message:"user logged in successfully",token:token});

 
    }catch(err){
        res.status(500).json({message:err});
        return;
    }

})


// later ? optional 
// profile -> edit 



app.listen(3001,()=>{console.log("Backend running on port 3001")});