declare module 'bcryptjs' {
  interface BcryptJs {
    hash(password: string, saltRounds: number): Promise<string>;
    compare(password: string, encrypted: string): Promise<boolean>;
  }

  const bcrypt: BcryptJs;
  export default bcrypt;
}
