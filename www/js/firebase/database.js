/*
 * $Id: database.js Oct 31, 2023 5:40:57 PM tta2627$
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

var dbRef = firebase.database().ref();

function nodeToRegistry(id, nodeData) {
	var registry = { id: id };
	for (let key in nodeData)
		registry[key] = nodeData[key];

	return registry;
}

function nodesToRegistries(nodes) {
	var registries = [];

	for (let id in nodes) {
		var registry = nodeToRegistry(id, nodes[id])
		registries.push(registry);
	}

	return registries;
}

async function getAriketakDB_P() {

    const queryResult =
        await dbRef
        .child("ariketak")
        .get();

    let registries = [];

    if (queryResult.exists()) {

        const nodes =
            queryResult.val();

        registries =
            nodesToRegistries(nodes);

    }

    return registries;
}

async function getGalderakAriketarenArabera(activityId) {

    const ariketak =
        await getAriketakDB_P();

    return ariketak.filter(q => {

        const parts =
            q.id.split("_");

        return parts[0] === activityId;

    });

}

async function getTaldeakDB_P() {

    const queryResult =
        await dbRef
        .child("taldeak")
        .get();

    let registries = [];

    if (queryResult.exists()) {

        registries =
            nodesToRegistries(
                queryResult.val()
            );

    }

    return registries;
}

async function getIkasleakTaldeArabera(groupId) {

    const queryResult =
        await dbRef
        .child("taldeak/" + groupId)
        .get();

    if (!queryResult.exists()) {

        return [];

    }

    const taldea =
        queryResult.val();

    const memberIds =
        Object.keys(
            taldea.kideak || {}
        );

    const students = [];

    for (const uid of memberIds) {

        const user =
            await getUserInfoDB_P(uid);

        students.push(user);

    }

    return students;

}

async function insertNewUserDB_P(pk, nodeData) {
	console.log("insertNewUserDB_P nodeData: " + JSON.stringify(nodeData, null, "\t\t"));

	await dbRef.child("users/" + pk).set(nodeData);

	var	registry = nodeToRegistry(pk, nodeData);
	return registry;
}

async function insertNewUserDB_P0(nodeData, password) {
	console.log("insertNewUserDB_P nodeData: " + JSON.stringify(nodeData, null, "\t\t"));

	var registry = { id: 0 };
	var queryResult = await dbRef.child("users").orderByChild("alias").equalTo(nodeData.alias).get();
	if (!queryResult.exists()) {
		var authUser = await signup_P(nodeData.email, password);

		var pk = authUser.user.uid;
		await dbRef.child("users/" + pk).set(nodeData);
		registry = nodeToRegistry(pk, nodeData);
	}
	else
		throw "Alias already in use";

	return registry;
}

async function getUserInfoDB_P(pk) {
	console.log("getUserInfoDB_P pk:" + pk);

	var queryResult = await dbRef.child("users/" + pk).get();

	var registry = { id: 0 };
	if (queryResult.exists()) {
		var nodeData = queryResult.val();
		registry = nodeToRegistry(pk, nodeData);
	}

	console.log("	registry: " + JSON.stringify(registry, null, "\t\t"));

	return registry;
}

async function updateUserDB_P(pk, changes) {

    console.log(
        "updateUserDB_P pk: " +
        pk +
        ", changes: " +
        JSON.stringify(changes, null, "\t")
    );

    await dbRef.child(
        "users/" + pk
    ).update(changes);

}

async function getInitialDataDB_P(userId, lessonId) {
	console.log("getInitialDataDB_P userId: " + userId + " lessonId:" + lessonId);

	var exerRegs = [];
	var solRegs = [];

	var queryResult = await dbRef.child("exercises").orderByChild("lesson").equalTo(lessonId).get();

	if (queryResult.exists()) {
		var exerNodes = queryResult.val();
		exerRegs = nodesToRegistries(exerNodes);

		for (let i in exerRegs) {
			var queryResult = await dbRef.child("solutions").orderByChild("student|exercise").equalTo(userId + "|" + exerRegs[i].id).get();

			var registries = [];
			if (queryResult.exists()) {
				var nodes = queryResult.val();
				registries = nodesToRegistries(nodes);
			}

			var solReg = { id: 0 };
			if (registries.length != 0)
				solReg = registries[0];

			solRegs.push(solReg);
			console.log("getInitialDataDB_P solRegs: " + JSON.stringify(solRegs));
		}
	}

	var initialData = {};
	initialData.appExercises = exerRegs;
	initialData.appSolutions = solRegs;

	console.log("	initialData: " + JSON.stringify(initialData, null, "\t\t"));

	return initialData;
}

async function insertNewSolutionDB_P(nodeData) {
	console.log("insertNewSolution_P nodeData: " + JSON.stringify(nodeData, null, "\t\t"));

	var pk = await dbRef.child("solutions").push(nodeData).key;

	var registry = nodeToRegistry(pk, nodeData);

	console.log("insertNewSolution_P registry: " + JSON.stringify(registry));

	return registry;
}

async function updateSolutionDB_P(pk, changes) {
	console.log("updateSolution_P pk: " + pk + ", changes: " + JSON.stringify(changes, null, "\t"));

	await dbRef.child("solutions/" + pk).update(changes);

	console.log("updateSolution_P 2");
}

async function getMarkDB_P(pk) {
	console.log("getMarkDB_P pk:" + pk);

	var queryResult = await dbRef.child("solutions/" + pk).get();

	var mark;
	if (queryResult.exists()) {
		var nodeData = queryResult.val();
		mark = nodeData.mark;
	}
	else
		mark = "-";

	console.log("	mark: " + mark);

	return mark;
}
