import styles from './app-message.module.css';

export const appMessagePresentation = {
    classNames: { root: styles.root, title: styles.title },
};
export const appMessageBehavior = {
    maxCount: 5,
    stack: true,
    duration: 3.6,
    top: 26,
};
