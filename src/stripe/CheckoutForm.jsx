import React, {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {useStripe, useElements, CardElement} from '@stripe/react-stripe-js';
import axios from 'axios';

import AppConstants from "../constants.js";
import CardSection from './CardSection';
import './CheckoutForm.css';

function CheckoutForm(props) {
    const stripe = useStripe();
    const elements = useElements();
    const navigate = useNavigate();
    const [values, setValues] = useState({fullname: "", emailaddress: "", personalMessage: "", showName: "public"});
    const [fieldErrors, setFieldErrors] = useState({});
    const [cardComplete, setCardComplete] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [errorPayment, setErrorPayment] = useState("");

    function handleInputChange(event) {
        setValues(Object.assign({}, values, {[event.target.name]: event.target.value}));
        setFieldErrors(Object.assign({}, fieldErrors, {[event.target.name]: false}));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        if (processing) return;
        const fullname = values.fullname.trim();
        const emailaddress = values.emailaddress.trim();
        if (props.donationInputError || props.donationCents < 100) {
            setErrorPayment("Enter a donation between $1.00 and $10,000.00.");
            return;
        }
        if (!fullname || fullname.length > 120) {
            setFieldErrors(Object.assign({}, fieldErrors, {fullname: true}));
            setErrorPayment("Enter your name (up to 120 characters).");
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailaddress) || emailaddress.length > 254) {
            setFieldErrors(Object.assign({}, fieldErrors, {emailaddress: true}));
            setErrorPayment("Enter a valid email address.");
            return;
        }
        if (!stripe || !elements) {
            setErrorPayment("Secure card payments are unavailable. Please reload and try again.");
            return;
        }

        setProcessing(true);
        setErrorPayment("");
        const donationDetails = {amount: props.donationCents, fullname: fullname, emailaddress: emailaddress, personalMessage: values.personalMessage, showName: values.showName};
        const requestKey = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(36).slice(2);

        try {
            const intentResponse = await axios.post(AppConstants.PAYMENT_SERVER_URL + "/api/donations/intent", donationDetails, {headers: {"Idempotency-Key": requestKey}});
            const result = await stripe.confirmCardPayment(intentResponse.data.clientSecret, {
                payment_method: {card: elements.getElement(CardElement), billing_details: {name: fullname, email: emailaddress}}
            });
            if (result.error) throw new Error(result.error.message || "The payment could not be completed.");
            if (!result.paymentIntent || result.paymentIntent.status !== "succeeded") throw new Error("The payment has not completed. Please follow any instructions shown by your bank.");
            await axios.post(AppConstants.PAYMENT_SERVER_URL + "/api/donations/confirm", Object.assign({paymentIntentId: result.paymentIntent.id}, donationDetails));
            navigate('/?a=thank+you', {replace: true});
        } catch (error) {
            const message = error.response && error.response.data && error.response.data.error ? error.response.data.error : (error.message || "The payment could not be completed. Please try again.");
            setErrorPayment(message);
        } finally {
            setProcessing(false);
        }
    }

    const disablePaymentButton = processing || props.donationInputError || !cardComplete || !stripe;
    return (
        <div>
            <form onSubmit={handleSubmit} className="donationForm" noValidate>
                <label htmlFor="fullname">Full Name:</label>
                <p className="helptext">Please enter as it appears on your credit/debit card</p>
                <input id="fullname" name="fullname" type="text" autoComplete="name" maxLength="120" required aria-invalid={!!fieldErrors.fullname} aria-describedby={fieldErrors.fullname ? "fullnameError" : undefined} className={fieldErrors.fullname ? "error" : ""} value={values.fullname} placeholder="Full Name" onChange={handleInputChange} />
                {fieldErrors.fullname && <p id="fullnameError" className="error" role="alert">Enter your name.</p>}

                <label htmlFor="emailaddress">Email Address:</label>
                <p className="helptext">We will send you a receipt for your records</p>
                <input id="emailaddress" name="emailaddress" type="email" autoComplete="email" maxLength="254" required aria-invalid={!!fieldErrors.emailaddress} aria-describedby={fieldErrors.emailaddress ? "emailError" : undefined} className={fieldErrors.emailaddress ? "error" : ""} value={values.emailaddress} placeholder="user@example.com" onChange={handleInputChange} />
                {fieldErrors.emailaddress && <p id="emailError" className="error" role="alert">Enter a valid email address.</p>}

                <label htmlFor="personalMessage">Personal Message:</label>
                <textarea id="personalMessage" name="personalMessage" rows="3" maxLength="500" value={values.personalMessage} placeholder="Share a public message on the donation page (optional)" onChange={handleInputChange} />

                <label htmlFor="showName">Donation Appearance</label>
                <p className="helptext">We can show your name next to your donation, or leave it as Anonymous</p>
                <select id="showName" name="showName" value={values.showName} onChange={handleInputChange}>
                    <option value="public">Show your name publicly as: {values.fullname}</option>
                    <option value="anonymous">Show the donor as: Anonymous</option>
                </select>

                <hr />
                <CardSection onCardElementChange={function (event) { setCardComplete(event.complete); setErrorPayment(event.error ? event.error.message : ""); }} />
                <div className="donationSubmit">
                    <p>We will charge your card for this amount: {props.totalChargeAmount.toLocaleString('en-US', {style: 'currency', currency: 'USD'})}</p>
                    <button type="submit" className="donate" disabled={disablePaymentButton} aria-busy={processing}>{processing ? "Processing…" : "Make Donation"}</button>
                    <p className="error" role="alert" aria-live="polite">{errorPayment}</p>
                </div>
            </form>
        </div>
    );
}

export default CheckoutForm;
