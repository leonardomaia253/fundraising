import React from 'react';
import CheckoutForm from './CheckoutForm';
import './ChargeForm.css';

class ChargeForm extends React.Component {

    render() {
        return (
            <div>
                <CheckoutForm onDonationChange={this.props.onDonationChange} donationAmount={this.props.donationAmount} donationCents={this.props.donationCents} totalChargeAmount={this.props.totalChargeAmount} donationInputError={this.props.donationInputError} />
            </div>
        );
    }
}

export default ChargeForm;
