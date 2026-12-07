function ReviewErr(message){
    const err = new Error(message);
    err.status = 400;
    return err;
}

function reviewScoreVal(score){
     if (score === undefined || score === null) throw ReviewErr("score must be supplied");

    if (typeof score === 'string') score = Number(score)

    if (!Number.isFinite(score) || !Number.isInteger(score) || score<1 || score>5) throw ReviewErr("score must be an integer between 1 and 5")

    return score
}

function reviewTextVal(review){
     if (review === undefined || review === null || typeof review !== "string" || review.trim().length===0) throw ReviewErr("review text must be supplied");
     review = review.trim()
     if (review.length>1000) throw ReviewErr("review text must be less than 1000 characters")

    return review

}

export default {
    ReviewErr,
    reviewScoreVal,
    reviewTextVal,
};