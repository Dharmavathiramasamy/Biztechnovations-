import { call, put } from "redux-saga/effects";
import { ApiMethod, endPoint } from "../../services/Apicall";
import actionTypes from "../actionTypes";

function* postcreatevisitSaga(action) {
  try {
    const { payload, requestKey } = action;
     console.log("=== START TRIP PAYLOAD ===");
    console.log(JSON.stringify(payload, null, 2));

    const response = yield call(
      
      ApiMethod.POST,
      endPoint.postcreatevisit,
      payload
    );
  
    console.log("response",response)
    if (response?.status >= 200 && response?.status < 300) {
      yield put({
        type: actionTypes.POST_CREATEVISIT_SUCCESS,
        payload: response?.data?.result ?? response?.data ?? response,
        requestKey,
      });
    } else {
      yield put({
        type: actionTypes.POST_CREATEVISIT_FAILURE,
        payload: "BAD REQUEST",
        requestKey,
      });
      
    }
  } catch (err) {
      console.log("=== START TRIP ERROR ===");
  console.log("Message:", err.message);
  console.log("Status:", err.response?.status);
  console.log(
    "Response:",
    JSON.stringify(err.response?.data, null, 2)
  );

    yield put({
      
      type: actionTypes.POST_CREATEVISIT_FAILURE_INVALID,
      payload: err.message || "INTERNAL SERVER ERROR",
      requestKey,
      
    });
    
  }
  
}



export default postcreatevisitSaga;
