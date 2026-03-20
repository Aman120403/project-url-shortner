import express from 'express';
import db from '../db/index.js';
import { usersTable } from '../model/index.js';
import { loginPostRequestBodySchema, signupPostRequestBodySchema } from '../validation/request.validation.js';
import { hashpasswordWithSalt } from '../utils/hash.js';
import { getUserByEmail } from '../services/user.service.js';
import { createUserToken } from '../utils/token.js';



const router = express.Router();

router.post('/signup', async (req, res) => {
    const validationResult = await signupPostRequestBodySchema.safeParseAsync(req.body);
    if(validationResult.error){
        return res.status(400).json({error: validationResult.error.issues });
    }

const {firstname, lastname, email, password} = validationResult.data;
    console.log(validationResult);

    const existingUser = await getUserByEmail(email);

    if(existingUser){
        return res
        .status(400)
        .json({error: `User with email ${email} already exists!`});

    }
    
    const {salt, password:hashedPassword} = hashpasswordWithSalt(password);

    const [user] = await db.insert(usersTable).values({
        email,
        firstname,
        lastname,
        salt,
        password:hashedPassword,
    })
    .returning({id: usersTable.id});

    return res.status(201).json({status:"success", data:  {userId: user.id}});
});

router.post('/login', async(req,res) =>{
    const validationResult =  await loginPostRequestBodySchema.safeParseAsync(req.body);
    if(validationResult.error){
        return res.status(400).json({error: validationResult.error.issues });
    }

    const {email, password} = validationResult.data;


    const user = await getUserByEmail(email);
    // console.log(user);

    if(!user){
        return res
        .status(400)
        .json({error: `User with email ${email} does not exists!`});

    }
    const {password: hashedPassword} = hashpasswordWithSalt(password, user.salt);

    if(user.password !== hashedPassword){
        return res.json({error:'Invalid password'});

    }
   const  token = await createUserToken({id:user.id});

    return res.json({token})

})

export default router;

