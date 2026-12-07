/*
 * $Id: auth.js Oct 31, 2023 5:40:57 PM tta2627$
 * 
 * Copyright (C) 2023 Maider Huarte Arrayago
 * 
 * This file is part of TTA2627_10_www.zip.
 * 
 * TTA2627_10_www.zip is intended for learning purposes only.
 * 
 * TTA2627_10_www.zip is free software: you can redistribute it and/or modify it under
 * the terms of the GNU General Public License as published by the Free Software
 * Foundation, either version 3 of the License, or (at your option) any later
 * version.
 * 
 * TTA2627_10_www.zip is distributed in the hope that it will be useful, but WITHOUT
 * ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
 * FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details
 * <http://www.gnu.org/licenses/>.
 */

var auth = firebase.auth();

async function signupFB_P(email, password) {
	console.log("signupFB_P email: "+email+" password: "+password);	

	var authUser= await auth.createUserWithEmailAndPassword(email, password);

	console.log("user created! "+JSON.stringify(authUser));
	return authUser.user.uid;
}

async function signinFB_P(email, password) {
	//console.log("signinFB_P email: "+email+" password: "+password);	
	
	var authUser= await auth.signInWithEmailAndPassword(email, password);
  
	//console.log("user in! "+JSON.stringify(authUser.user.uid));	
  return authUser.user.uid;
}

async function getCurrentFirebaseUid_P() {
    return new Promise(resolve => {
        auth.onAuthStateChanged(user => {
            if (user) {
                resolve(user.uid);
            } else {
                resolve(null);
            }
        });
    });
}

async function signoutFB_P() {
	await auth.signOut();
  //console.log("user out!");
}

async function resetPasswordEmailFB_P(email) {
	//console.log("signupFB_P resetPasswordEmailFB_P: "+email);

	await auth.sendPasswordResetEmail(email);

//	console.log("Password reset email sent! ");
}

async function signup_P(email, password) {
	console.log("signup_P");

	var authUser = await auth.createUserWithEmailAndPassword(email, password);

	console.log("	User created! " + JSON.stringify(authUser, null, "\t"));

	return authUser;
}

async function signin_P(email, password) {
	console.log("signin_P");

	var authUser = await auth.signInWithEmailAndPassword(email, password);

	console.log("	User in! " + JSON.stringify(authUser, null, "\t"));

	return authUser;
}

async function signout_P() {
	console.log("signout_P");

	await auth.signOut();

	console.log("	USER SIGNED OUT!");
}
