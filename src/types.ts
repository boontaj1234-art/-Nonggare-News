export interface NewsItem {
  id: string;
  docNumber: string;
  newsDate: string;
  title: string;
  imageUrl: string;
  details: string;
  reporter: string;
  createdAt: string;
}

export interface AdminAccount {
  username: string;
  password: string;
}
