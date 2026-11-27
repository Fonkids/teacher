/*
 * $Id: authSB.js Oct 31, 2021 5:40:57 PM tta2627$
 *
 * Copyright (C) 2021 Maider Huarte Arrayago
 *
 * This file is part of TTA2627_10_www.zip.
 *
 * TTA2627_10_www.zip is  intended for learning purposes only.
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

const authSB = supabaseProj.auth;

async function signupSB_P(email, password) {
//	console.log("signupSB_P email: " + email + " password: " + password);

	var result = await authSB.signUp({ email: email, password: password });

	if (result.error)
		throw result.error;

//	console.log("\tSUPABASE USER CREATED! " + JSON.stringify(result.data, null, "\t"));

	return result.data.user.id;
}

async function signinSB_P(email, password) {
//	console.log("signinSB_P email: " + email + " password: " + password);

	var result = await authSB.signInWithPassword({ email: email, password: password });

	if (result.error)
		throw result.error;

//	console.log("\tSUPABASE USER IN! " + JSON.stringify(result, null, "\t"));

	return result.data.user.id;
}

async function signoutSB_P() {
//	console.log("signoutSB_P");

	var result = await authSB.signOut();

	if (result.error)
		throw result.error;

//	console.log("\tSUPABASE USER SIGNED OUT!");
}

async function resetPasswordEmailSB_P(email) {
	//console.log("signupFB_P resetPasswordEmailSB_P: "+email);

	var result = await supabaseProj.auth.resetPasswordForEmail(email);

	if (result.error)
		throw result.error;

//	console.log("Password reset email sent! ");
}
