
(function () {
    function ReviewErr(message) {
        const err = new Error(message);
        err.status = 400;
        return err;
    }

    function checkId(id, varName = 'id') {
        if (!id) throw ReviewErr(`You must provide a ${varName}`);
        if (typeof id !== 'string') throw ReviewErr(`${varName} must be a string`);
        id = id.trim();
        if (id.length === 0) {
            throw ReviewErr(`${varName} cannot be an empty string or just spaces`);
        }
        if (!/^[a-fA-F0-9]{24}$/.test(id)) {
            throw ReviewErr(`${varName} invalid object ID`);
        }
        return id;
    }

    function reviewScoreVal(score) {
        if (score === undefined || score === null) throw ReviewErr("score must be supplied");

        if (typeof score === 'string') score = Number(score)

        if (!Number.isFinite(score) || !Number.isInteger(score) || score < 1 || score > 5) throw ReviewErr("score must be an integer between 1 and 5")

        return score
    }

    function reviewTextVal(review) {
        if (review === undefined || review === null || typeof review !== "string" || review.trim().length === 0) throw ReviewErr("review text must be supplied");
        review = review.trim()
        if (review.length > 1000) throw ReviewErr("review text must be less than 1000 characters")

        return review
    }

    function updateAverageRating(averageRating, reviewCount) {
        const average_rating = document.getElementById("average-rating")
        if (reviewCount === 1) {
            average_rating.textContent = `${averageRating} / 5 (1 review)`
        }
        else if (reviewCount > 1) {
            average_rating.textContent = `${averageRating} / 5 (${reviewCount} reviews)`
        }
        else {
            average_rating.textContent = `No reviews yet`
        }
    }

    function buildReviewCard(review) {
        const li = document.createElement('li');
        li.className = 'review-card';
        li.dataset.reviewId = review._id;
        li.dataset.rating = String(review.rating);

        const ratingEl = document.createElement('p');
        ratingEl.className = 'review-rating';
        ratingEl.textContent = `Rating: ${review.rating} / 5`;

        const textEl = document.createElement('p');
        textEl.className = 'review-text';
        textEl.textContent = review.text;

        const metaEl = document.createElement('p');
        metaEl.className = 'review-meta';
        metaEl.textContent = `Posted: ${review.createdAt}`;

        li.append(ratingEl, textEl, metaEl);

        if (review.isAuthor !== false) {
            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'review-actions';

            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'edit-review-btn';
            editBtn.dataset.reviewId = review._id;
            editBtn.textContent = 'Edit';

            const deleteBtn = document.createElement('button');
            deleteBtn.type = 'button';
            deleteBtn.className = 'delete-review-btn';
            deleteBtn.dataset.reviewId = review._id;
            deleteBtn.textContent = 'Delete';

            actionsDiv.append(editBtn, deleteBtn);
            li.appendChild(actionsDiv);
        }

        return li;
    }

    async function openEditForm(card) {
        if (card.querySelector('.edit-review-form')) return;

        const currentRating = card.dataset.rating;
        const currentText = card.querySelector('.review-text').textContent;

        const displayEls = card.querySelectorAll(
            '.review-rating, .review-text, .review-meta, .review-actions'
        );
        displayEls.forEach((el) => {
            el.hidden = true;
        });

        const form = document.createElement('form');
        form.className = 'edit-review-form';

        const errorEl = document.createElement('p');
        errorEl.className = 'error';
        errorEl.hidden = true;

        const select = document.createElement('select');
        select.className = 'edit-rating';
        for (let i = 5; i >= 1; i--) {
            const option = document.createElement('option');
            option.value = String(i);
            option.textContent = `${i} / 5`;
            select.appendChild(option);
        }
        select.value = String(currentRating);

        const textarea = document.createElement('textarea');
        textarea.className = 'edit-text';
        textarea.rows = 3;
        textarea.value = currentText;

        const saveBtn = document.createElement('button');
        saveBtn.type = 'submit';
        saveBtn.textContent = 'Save';

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.textContent = 'Cancel';

        cancelBtn.addEventListener('click', () => {
            form.remove();
            displayEls.forEach((el) => {
                el.hidden = false;
            });
        });

        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            errorEl.textContent = '';
            errorEl.hidden = true;

            const reviewId = card.dataset.reviewId;
            const newRating = Number(select.value);
            const newText = textarea.value.trim();

            if (!Number.isInteger(newRating) || newRating < 1 || newRating > 5) {
                errorEl.textContent = 'Rating must be a whole number from 1 to 5.';
                errorEl.hidden = false;
                return;
            }

            if (newText.length === 0 || newText.length > 1000) {
                errorEl.textContent = 'Review text must be between 1 and 1,000 characters.';
                errorEl.hidden = false;
                return;
            }

            try {
                const res = await fetch(`/reviews/${encodeURIComponent(reviewId)}`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json'
                    },
                    body: JSON.stringify({ rating: newRating, text: newText })
                });

                const data = await res.json();

                if (!res.ok) {
                    errorEl.textContent = data.error || 'Could not update review.';
                    errorEl.hidden = false;
                    return;
                }

                const updatedRating = data.review?.rating ?? newRating;
                const updatedText = data.review?.text ?? newText;

                card.dataset.rating = String(updatedRating);
                card.querySelector('.review-rating').textContent = `Rating: ${updatedRating} / 5`;
                card.querySelector('.review-text').textContent = updatedText;

                updateAverageRating(data.averageRating, data.reviewCount);

                form.remove();
                displayEls.forEach((el) => {
                    el.hidden = false;
                });
            } catch (e) {
                errorEl.textContent = 'Could not reach the server. Please try again.';
                errorEl.hidden = false;
            }
        });

        form.append(errorEl, select, textarea, saveBtn, cancelBtn);
        card.appendChild(form);
    }

    async function handleDeleteReview(card) {
        const reviewId = card.dataset.reviewId;
        if (!reviewId) return;

        if (!window.confirm('Are you sure you want to delete this review?')) {
            return;
        }

        let errorEl = card.querySelector('.delete-error');
        if (errorEl) {
            errorEl.textContent = '';
            errorEl.hidden = true;
        }

        const deleteBtn = card.querySelector('.delete-review-btn');
        if (deleteBtn) deleteBtn.disabled = true;

        try {
            const res = await fetch(`/reviews/${encodeURIComponent(reviewId)}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json'
                }
            });

            const data = await res.json();

            if (!res.ok) {
                if (!errorEl) {
                    errorEl = document.createElement('p');
                    errorEl.className = 'error delete-error';
                    card.appendChild(errorEl);
                }
                errorEl.textContent = data.error || 'Could not delete review.';
                errorEl.hidden = false;
                if (deleteBtn) deleteBtn.disabled = false;
                return;
            }

            const reviewsSection = card.closest('.reviews-section');
            const reviewsList = document.getElementById('reviews-list');

            card.remove();
            updateAverageRating(data.averageRating, data.reviewCount);

            if (reviewsList && reviewsList.children.length === 0) {
                reviewsList.remove();
                if (reviewsSection && !document.getElementById('no-reviews-msg')) {
                    const emptyMsg = document.createElement('p');
                    emptyMsg.id = 'no-reviews-msg';
                    emptyMsg.textContent = 'This seller has not received any reviews yet.';
                    reviewsSection.appendChild(emptyMsg);
                }
            }
        } catch (e) {
            if (!errorEl) {
                errorEl = document.createElement('p');
                errorEl.className = 'error delete-error';
                card.appendChild(errorEl);
            }
            errorEl.textContent = 'Could not reach the server. Please try again.';
            errorEl.hidden = false;
            if (deleteBtn) deleteBtn.disabled = false;
        }
    }

    function clearError() {
        const errorEl = document.getElementById('review-error');
        if (errorEl) {
            errorEl.textContent = '';
            errorEl.hidden = true;
        }
    }

    function showError(message) {
        const errorEl = document.getElementById('review-error');
        if (errorEl) {
            errorEl.textContent = message;
            errorEl.hidden = false;
        }
    }

    const reviewSection = document.querySelector(".reviews-section")
    const reviewFormSection = document.querySelector(".review-form-section")
    const reviewForm = document.getElementById("review-form")

    if (reviewForm) {
        reviewForm.addEventListener('submit', async (event) => {
            clearError()
            event.preventDefault()
            try {
                let sellerId = document.getElementById('sellerId').value;
                let transactionId = document.getElementById('transactionId').value;
                let rating = document.getElementById('rating').value;
                let review_text = document.getElementById('review-text').value;

                sellerId = checkId(sellerId)
                transactionId = checkId(transactionId)
                rating = reviewScoreVal(rating)
                review_text = reviewTextVal(review_text)

                const response = await fetch("/reviews", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Accept: 'application/json',

                    },
                    body: JSON.stringify({ sellerId, transactionId, rating, text: review_text })
                });

                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    throw new Error(data.error || `HTTP error! Status: ${response.status}`);
                }

                const no_reviews_msg = document.getElementById("no-reviews-msg")
                if (no_reviews_msg) {
                    no_reviews_msg.remove()
                }

                let reviewsList = document.getElementById('reviews-list');
                if (!reviewsList) {
                    reviewsList = document.createElement('ul');
                    reviewsList.id = 'reviews-list';
                    reviewSection.append(reviewsList);
                }
                reviewsList.prepend(buildReviewCard(data.review));
                updateAverageRating(data.averageRating, data.reviewCount);

                if (reviewFormSection) reviewFormSection.remove()




            }
            catch (e) {
                event.preventDefault();
                showError(e.message);
            }


        })
    }

    if (reviewSection) {
        reviewSection.addEventListener("click", async (event) => {
            const editBtn = event.target.closest('.edit-review-btn');
            if (editBtn) {
                const reviewCard = editBtn.closest('.review-card');
                if (reviewCard) openEditForm(reviewCard);
                return;
            }

            const deleteBtn = event.target.closest('.delete-review-btn');
            if (deleteBtn) {
                const reviewCard = deleteBtn.closest('.review-card');
                if (reviewCard) handleDeleteReview(reviewCard);
            }
        })
    }
})();
