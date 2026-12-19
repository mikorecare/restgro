import type {Metadata} from 'next';
import {BlogPage} from '@/components/blog/BlogPage';
import {blogSeo} from '@/components/blog/data';
import './blog.css';
export const metadata:Metadata={title:blogSeo.title,description:blogSeo.description,alternates:{canonical:blogSeo.canonical},openGraph:{title:blogSeo.title,description:blogSeo.description,images:[blogSeo.image]}};
export default function Page(){return <BlogPage/>}
