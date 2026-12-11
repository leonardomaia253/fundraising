import React from 'react';
import {CardElement} from '@stripe/react-stripe-js';

class CardSection extends React.Component {
    render() {
        return (
            <div role="group" aria-labelledby="stripeCardElementLabel">
                <div id="stripeCardElementLabel" className="cardElementLabel">Credit / Debit Card Details:</div>
                <p className="helptext">Card details are transmitted securely and we do not store them</p>

                <CardElement onChange={this.props.onCardElementChange} options={{hidePostalCode: false}} style={{base: {fontSize: '16px'}}} />
            </div>

        );
    }
};

export default CardSection;
