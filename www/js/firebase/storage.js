/*
 * $Id: storage.js Oct 31, 2023 5:40:57 PM tta2627$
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

var storageRef = firebase.storage().ref();

async function uploadFile_P(pathToFile, file, metadata) {
	console.log("uploadFile_P 1 ");

	await storageRef.child(pathToFile).put(file, metadata);
	var url = await storageRef.child(pathToFile).getDownloadURL();

	console.log("\tFile uploaded: " + storageRef.child(pathToFile).fullPath);

	return url;
}
