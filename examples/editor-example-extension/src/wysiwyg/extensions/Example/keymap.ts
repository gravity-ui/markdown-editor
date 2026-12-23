import {insertExample} from './commands/insertExample';

export function exampleKeymap(key: string) {
    return {[key]: insertExample};
}
