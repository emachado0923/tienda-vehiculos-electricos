-- AlterTable
ALTER TABLE `Order` MODIFY `paymentMethod` ENUM('CARD', 'PSE', 'PAYPAL', 'STRIPE', 'MERCADOPAGO') NOT NULL;

